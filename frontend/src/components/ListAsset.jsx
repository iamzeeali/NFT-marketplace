import React, { useState } from "react";
import { Contract, parseUnits } from "ethers";
import { saveAsset } from "../api"; // make sure this exists (POST to backend)

export default function ListAsset({
  provider,
  address,
  contractAddress,
  abi,
  disabled = false,
  role,
}) {
  const [form, setForm] = useState({
    name: "",
    description: "",
    image: "",
    price: "", // in MONEY (18 decimals)
    uri: "", // optional metadata URI
  });
  const [status, setStatus] = useState("");
  const [txHash, setTxHash] = useState(null);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function assertValidContract(p, addr) {
    const code = await p.getCode(addr);
    if (!code || code === "0x") {
      throw new Error(`No contract code at ${addr} on this network.`);
    }
  }

  async function list() {
    try {
      if (disabled) {
        alert(
          "Switch role to Seller and select the Seller account in MetaMask."
        );
        return;
      }
      if (!provider) {
        alert("Connect wallet first");
        return;
      }
      if (!address) {
        alert("No active account");
        return;
      }

      await assertValidContract(provider, contractAddress);

      const signer = await provider.getSigner();
      const c = new Contract(contractAddress, abi, signer);

      // Validate inputs
      const moneyStr = String(form.price || "0").trim();
      if (moneyStr === "" || isNaN(Number(moneyStr))) {
        alert("Enter a valid price (MONEY, e.g. 10)");
        return;
      }

      // Predict token id which will be minted by this call
      setStatus("Preparing listing…");
      const nextId = await c.nextAssetId(); // BigInt
      const assetId = Number(nextId);

      // List on-chain
      setStatus("Listing on-chain…");
      const price = parseUnits(moneyStr, 18); // MONEY has 18 decimals
      const tx = await c.listAsset(price, form.uri || "");
      const receipt = await tx.wait();
      setTxHash(tx.hash);

      // Auto-approve marketplace contract to transfer seller’s asset later
      setStatus("Granting transfer approval…");
      const marketplaceAddr = await c.getAddress();
      const alreadyApproved = await c.isApprovedForAll(
        address,
        marketplaceAddr
      );
      if (!alreadyApproved) {
        const tx2 = await c.setApprovalForAll(marketplaceAddr, true);
        await tx2.wait();
      }

      // Save to backend (Mongo)
      setStatus("Saving to database…");
      await saveAsset({
        assetId,
        name: form.name || `Asset #${assetId}`,
        description: form.description || "",
        image: form.image || "",
        price: price.toString(), // store raw 18d string
        owner: address,
        uri: form.uri || "",
      });

      setStatus("Listed ✅");
      alert(`Asset listed! ID = ${assetId}\nTx: ${tx.hash}`);
    } catch (e) {
      console.error(e);
      setStatus(e.reason || e.message || "Error");
      alert(e.reason || e.message || "Error");
    }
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
        List Asset {role === "seller" ? "" : "(Seller only)"}
      </h5>

      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr 1fr" }}>
        <input
          name="name"
          placeholder="Name"
          value={form.name}
          onChange={onChange}
          className="form-control"
          required
        />
        <input
          name="price"
          placeholder="Price in MONEY"
          value={form.price}
          onChange={onChange}
          className="form-control"
          required
        />
        <input
          name="image"
          placeholder="Image URL"
          value={form.image}
          onChange={onChange}
          className="form-control"
        />
        <input
          name="description"
          placeholder="Description"
          value={form.description}
          onChange={onChange}
          className="form-control"
        />
      </div>

      <button
        onClick={list}
        disabled={disabled || !provider || !address}
        style={{ marginTop: 10 }}
        className="btn btn-primary btn-block my-1"
      >
        {disabled ? "Set role to Seller" : "List"}
      </button>

      <div style={{ fontSize: 12, opacity: 0.7, marginTop: 6 }}>
        {status}
        {txHash ? (
          <>
            {" "}
            — tx <code>{txHash.slice(0, 10)}…</code>
          </>
        ) : null}
      </div>
    </div>
  );
}
