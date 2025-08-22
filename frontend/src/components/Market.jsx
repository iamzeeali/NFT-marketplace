import React, { useEffect, useState } from "react";
import { ethers, Contract } from "ethers";
import {
  fetchAssets,
  fetchOwnerships,
  markSold,
  recordOwnership,
} from "../api";

export default function Market({
  provider,
  address,
  contractAddress,
  abi,
  disabled = false,
  role,
}) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchAssets();
        setItems(
          (data || []).map((a) => ({ ...a, assetId: Number(a.assetId) }))
        );
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  // const onHistory = (assetId) => {
  // const data =  fetchOwnerships(assetId)
  // setOwner()
  // }

  async function assertValidContract(p, addr) {
    const code = await p.getCode(addr);
    if (!code || code === "0x") {
      throw new Error(`No contract code at ${addr} on this network.`);
    }
  }

  // --- helpers to detect PoC variant ---
  async function hasMoneyId(c) {
    try {
      await c.MONEY(); // ERC1155 "money token id"
      return true;
    } catch {
      return false;
    }
  }

  async function getMoneyAddress() {
    const env = import.meta.env.VITE_MONEY_ADDRESS;
    return env && /^0x[a-fA-F0-9]{40}$/.test(env) ? env : null;
  }

  // Heuristic: coerce any incoming price to 18-decimals (bigint)
  // - If it's already a bigint, use it.
  // - If it's a string/number with >19 digits and all numeric, treat as raw.
  // - Otherwise, treat as human units and parse to 18 decimals.
  function toWei18(value) {
    if (typeof value === "bigint") return value;
    const s = String(value ?? "");
    if (/^\d+$/.test(s) && s.length > 19) return BigInt(s); // looks like raw 18d
    if (s.trim() === "") throw new Error("Missing price");
    return ethers.parseUnits(s, 18); // human -> raw
  }

  function toWei18(value) {
    if (typeof value === "bigint") return value;
    const s = String(value ?? "");
    if (/^\d+$/.test(s) && s.length > 19) return BigInt(s); // already raw
    if (s.trim() === "") throw new Error("Missing price");
    return ethers.parseUnits(s, 18); // human -> raw
  }

  async function netInfo(p) {
    try {
      const n = await p.getNetwork();
      return { chainId: Number(n.chainId), name: n.name };
    } catch {
      return { chainId: undefined, name: "unknown" };
    }
  }

  async function ensureBuyerApprovalAndBalance(signer, c, asset, setStatus) {
    // resolve provider & basics
    const provider = signer.provider;
    const me = await signer.getAddress();
    const marketAddr = await c.getAddress();
    const { chainId, name } = await netInfo(provider);

    // normalize price -> 18d bigint
    const need = toWei18(asset.price ?? asset.priceHuman ?? asset.priceRaw);

    // quick contract code sanity (prevents reading a blank instance)
    const code = await provider.getCode(marketAddr);
    if (!code || code === "0x") {
      throw new Error(
        `No contract code at ${marketAddr} on chain ${chainId}. Check VITE_CONTRACT_ADDRESS / network.`
      );
    }

    // Variant A: single ERC-1155 with MONEY() id
    let using1155Money = false;
    try {
      await c.MONEY();
      using1155Money = true;
    } catch {}

    if (using1155Money) {
      const moneyId = await c.MONEY();
      const bal = await c.balanceOf(me, moneyId); // bigint

      // 🔊 DEBUG: print everything we rely on
      console.log("[BUY DEBUG]", {
        chainId,
        network: name,
        me,
        marketAddr,
        moneyId: String(moneyId),
        balanceRaw: bal.toString(),
        balanceHuman: ethers.formatUnits(bal, 18),
        needRaw: need.toString(),
        needHuman: ethers.formatUnits(need, 18),
        assetOwner: asset.owner,
        assetPriceRaw: (asset.price ?? "").toString?.() ?? String(asset.price),
      });

      if (bal < need) {
        const haveHuman = ethers.formatUnits(bal, 18);
        const needHuman = ethers.formatUnits(need, 18);
        throw new Error(
          `Insufficient MONEY. Have ${haveHuman}, need ${needHuman}. Click "Get Airdrop" as Buyer first.`
        );
      }

      // approval (buyer -> marketplace)
      const ok = await c.isApprovedForAll(me, marketAddr);
      if (!ok) {
        setStatus?.("Approving marketplace to spend your MONEY…");
        await (await c.setApprovalForAll(marketAddr, true)).wait();
      }
      return; // done
    }

    // Variant B: separate ERC-20
    const moneyAddr = import.meta.env.VITE_MONEY_ADDRESS;
    if (!moneyAddr || !/^0x[a-fA-F0-9]{40}$/.test(moneyAddr)) {
      throw new Error("VITE_MONEY_ADDRESS is missing/invalid for ERC-20 mode.");
    }

    const erc20 = new Contract(
      moneyAddr,
      [
        "function balanceOf(address) view returns (uint256)",
        "function allowance(address,address) view returns (uint256)",
        "function approve(address,uint256) returns (bool)",
      ],
      signer
    );

    const bal = await erc20.balanceOf(me);

    console.log("[BUY DEBUG-ERC20]", {
      chainId,
      network: name,
      me,
      marketAddr,
      moneyAddr,
      balanceRaw: bal.toString(),
      balanceHuman: ethers.formatUnits(bal, 18),
      needRaw: need.toString(),
      needHuman: ethers.formatUnits(need, 18),
    });

    if (bal < need) {
      const haveHuman = ethers.formatUnits(bal, 18);
      const needHuman = ethers.formatUnits(need, 18);
      throw new Error(
        `Insufficient MONEY. Have ${haveHuman}, need ${needHuman}. Use Airdrop / Buy MONEY first.`
      );
    }

    const allowance = await erc20.allowance(me, marketAddr);
    if (allowance < need) {
      setStatus?.("Approving MONEY allowance…");
      await (await erc20.approve(marketAddr, need)).wait();
    }
  }

  async function sellerApprovalCheck(c, asset) {
    const marketAddr = await c.getAddress();
    const ok = await c.isApprovedForAll(asset.owner, marketAddr);
    if (!ok) {
      throw new Error(
        "Seller has not approved the marketplace to transfer this NFT. Switch to Seller and click Approve (one-time)."
      );
    }
  }

  async function loadOnchainAsset(c, id) {
    const a = await c.assets(id);
    // expected fields: owner, price, listed / sold flags (depending on your contract)
    return a;
  }

  async function buy(a) {
    try {
      if (disabled) {
        alert("Switch role to Buyer and select the Buyer account in MetaMask.");
        return;
      }
      if (!provider) throw new Error("Connect wallet first");
      if (!address) throw new Error("No active account");
      if (a.assetId == null || Number.isNaN(a.assetId))
        throw new Error("Invalid assetId");

      await assertValidContract(provider, contractAddress);

      const signer = await provider.getSigner();
      const me = await signer.getAddress();
      const c = new Contract(contractAddress, abi, signer);

      // fetch authoritative on-chain state
      const on = await loadOnchainAsset(c, a.assetId);

      // guard: listed & not self
      if (on.listed === false) throw new Error("Asset is not listed.");
      if (on.owner && on.owner.toLowerCase() === me.toLowerCase()) {
        throw new Error("You cannot buy your own asset.");
      }

      // approvals
      setStatus("Checking seller approval…");
      await sellerApprovalCheck(c, on);

      setStatus("Checking your balance & approval…");
      await ensureBuyerApprovalAndBalance(signer, c, on);

      // purchase
      setStatus("Purchasing on-chain…");
      const tx = await c.purchaseAsset(a.assetId);
      const r = await tx.wait();

      // record in DB (optional)
      setStatus("Recording ownership…");
      try {
        await markSold(a.assetId, me);
        await recordOwnership({
          txHash: r.hash,
          assetId: a.assetId,
          from: on.owner,
          to: me,
        });
      } catch (e) {
        console.warn("DB update failed (non-critical)", e);
      }

      // refresh
      const fresh = await fetchAssets();
      setItems(
        (fresh || []).map((x) => ({ ...x, assetId: Number(x.assetId) }))
      );
      setStatus("Done ✅");
    } catch (e) {
      console.error(e);
      const msg = e.reason || e.shortMessage || e.message || "Error";
      setStatus(msg);
      alert(msg);
    }
  }

  function canBuy(a) {
    return !disabled && !!provider && !!address && a.listed;
  }

  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 10,
        padding: 12,
        marginTop: 12,
      }}
    >
      <h5 style={{ fontWeight: 600, marginBottom: 8 }}>
        BAZAR {role === "buyer" ? "" : "(Buyer only)"}
      </h5>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
        {items.length === 0 && (
          <div style={{ opacity: 0.6 }}>
            No items yet. List something as Seller.
          </div>
        )}

        {items.map((a) => (
          <div
            key={a.assetId}
            style={{
              width: 280,
              border: "1px solid #eee",
              borderRadius: 10,
              padding: 10,
            }}
          >
            {a.image ? (
              <img
                src={a.image}
                alt=""
                style={{
                  width: "100%",
                  height: 140,
                  objectFit: "cover",
                  borderRadius: 8,
                }}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  height: 140,
                  background: "#f3f4f6",
                  borderRadius: 8,
                  display: "grid",
                  placeItems: "center",
                  color: "#9ca3af",
                }}
              >
                no image
              </div>
            )}

            <div style={{ marginTop: 8 }}>
              <div style={{ fontWeight: 600 }}>
                {a.name || `Asset #${a.assetId}`}
              </div>
              <div style={{ fontSize: 12, opacity: 0.7, marginTop: 2 }}>
                {a.description}
              </div>
              <div style={{ fontSize: 11, marginTop: 6 }}>
                <b>Price:</b> {a.price}
              </div>
              <div
                style={{
                  fontSize: 10,
                  opacity: 0.9,
                  marginTop: 2,
                  color: "blue",
                }}
              >
                Owner: {a.owner}
              </div>
            </div>

            <button
              onClick={() => buy(a)}
              disabled={!canBuy(a)}
              style={{ marginTop: 10, width: "100%" }}
              className="btn btn-primary"
            >
              {disabled ? "Select Buyer role" : a.listed ? "Buy" : "Sold out!"}
            </button>
          </div>
        ))}
      </div>

      <div style={{ fontSize: 12, opacity: 0.7, marginTop: 8 }}>{status}</div>
    </div>
  );
}
