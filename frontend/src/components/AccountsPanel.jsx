import React, { useEffect, useMemo, useState } from "react";
import { BrowserProvider } from "ethers";
import { useRole } from "../roles/RoleContext";

export default function AccountsPanel({ onProviderReady }) {
  const [provider, setProvider] = useState(null);
  const [active, setActive] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [chainId, setChainId] = useState(null);

  const { role, setRole, sellerAddr, setSellerAddr, buyerAddr, setBuyerAddr } =
    useRole();

  // Init provider + request accounts + subscribe to changes
  useEffect(() => {
    (async () => {
      if (!window.ethereum) return;
      const p = new BrowserProvider(window.ethereum);
      setProvider(p);
      onProviderReady?.(p);

      const accs = await p.send("eth_requestAccounts", []);
      setAccounts(accs);
      setActive(accs[0] || null);

      const cid = await p.send("eth_chainId", []);
      setChainId(cid);

      const onAccChanged = (accs2) => {
        setAccounts(accs2);
        setActive(accs2[0] || null);
      };
      const onChainChanged = (cid2) => {
        setChainId(cid2);
        // Full refresh keeps app state consistent with chain switch
        window.location.reload();
      };

      window.ethereum.on("accountsChanged", onAccChanged);
      window.ethereum.on("chainChanged", onChainChanged);

      return () => {
        window.ethereum.removeListener("accountsChanged", onAccChanged);
        window.ethereum.removeListener("chainChanged", onChainChanged);
      };
    })();
  }, []);

  // Handy UI helpers
  const short = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "—");
  const isLocalhost = useMemo(() => {
    // Hardhat localhost chainId is 0x7a69 (31337)
    return chainId && chainId.toLowerCase() === "0x7a69";
  }, [chainId]);

  const roleAddr =
    role === "seller" ? sellerAddr : role === "buyer" ? buyerAddr : null;
  const mismatch =
    !!role &&
    !!roleAddr &&
    !!active &&
    roleAddr.toLowerCase() !== active.toLowerCase();

  // Actions
  const mapActiveToSeller = () => {
    if (!active) return alert("No active MetaMask account. Connect wallet.");
    setSellerAddr(active);
    if (role !== "seller") setRole("seller");
  };
  const mapActiveToBuyer = () => {
    if (!active) return alert("No active MetaMask account. Connect wallet.");
    setBuyerAddr(active);
    if (role !== "buyer") setRole("buyer");
  };

  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        padding: 12,
        borderRadius: 10,
        marginBottom: 12,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <div style={{ fontWeight: 600 }}>Accounts & Roles</div>
        <div style={{ fontSize: 12, opacity: 0.7 }}>
          Chain: {chainId || "—"} {isLocalhost ? "(Localhost 8545)" : ""}
        </div>
      </div>

      <div style={{ fontSize: 13, marginBottom: 8 }}>
        Active MetaMask account: <b>{short(active)}</b>
      </div>

      <div
        style={{
          display: "grid",
          gap: 8,
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          marginBottom: 10,
        }}
      >
        <button
          className="btn btn-primary"
          onClick={mapActiveToSeller}
          disabled={!active}
        >
          Use Active as Seller
        </button>
        <button
          className="btn btn-primary"
          onClick={mapActiveToBuyer}
          disabled={!active}
        >
          Use Active as Buyer
        </button>
        <button
          className="btn btn-primary"
          onClick={() => setRole("seller")}
          disabled={!sellerAddr}
        >
          Switch role → Seller
        </button>
        <button
          className="btn btn-primary"
          onClick={() => setRole("buyer")}
          disabled={!buyerAddr}
        >
          Switch role → Buyer
        </button>
      </div>

      <div style={{ display: "grid", gap: 4, fontSize: 13 }}>
        <div>
          Seller:{" "}
          {sellerAddr ? <code>{short(sellerAddr)}</code> : <i>not set</i>}
        </div>
        <div>
          Buyer: {buyerAddr ? <code>{short(buyerAddr)}</code> : <i>not set</i>}
        </div>
        <div>
          Role: <b>{role || "—"}</b>
        </div>
      </div>

      {mismatch && (
        <div style={{ marginTop: 10, color: "#b91c1c", fontSize: 13 }}>
          ⚠️ Role/account mismatch: Switch MetaMask to{" "}
          <code>{short(roleAddr)}</code> to use the <b>{role}</b> features.
        </div>
      )}

      {!isLocalhost && (
        <div
          style={{
            marginTop: 8,
            color: "#92400e",
            background: "#fffbeb",
            border: "1px solid #f59e0b",
            padding: 8,
            borderRadius: 8,
            fontSize: 12,
          }}
        >
          You’re not on Localhost 8545. For this PoC, switch MetaMask network to{" "}
          <b>Localhost (31337)</b>.
        </div>
      )}
    </div>
  );
}
