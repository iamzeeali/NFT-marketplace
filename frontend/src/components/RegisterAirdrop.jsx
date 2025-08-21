import React, { useState } from "react";
import { adminRegister } from "../api";

export default function RegisterAirdrop({ address }) {
  const [tx, setTx] = useState(null);
  const [loading, setLoading] = useState(false);

  async function go() {
    setLoading(true);
    const res = await adminRegister(address);
    setTx(res.txHash || null);
    setLoading(false);
    if (res.error) alert(res.error);
  }

  return (
    <div style={{ border: "1px solid #ddd", padding: 12, marginBottom: 12 }}>
      <h3>Register (Airdrop 1000 MONEY)</h3>
      <button onClick={go} disabled={!address || loading}>
        {loading ? "Sending…" : "Get Airdrop"}
      </button>
      {tx && <div>Tx: {tx}</div>}
      <p style={{ fontSize: 12, opacity: 0.8 }}>
        This calls backend → contract (ownerAirdrop) to prove backend-to-chain
        connection.
      </p>
    </div>
  );
}
