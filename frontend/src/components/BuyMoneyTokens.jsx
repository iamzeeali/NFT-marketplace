import React, { useState } from "react";
import { Contract, parseEther } from "ethers";

export default function BuyMoneyTokens({
  provider,
  address,
  contractAddress,
  abi,
}) {
  const [valueEth, setValueEth] = useState("0.001");
  const [tx, setTx] = useState(null);

  async function buy() {
    const signer = await provider.getSigner();
    const c = new Contract(contractAddress, abi, signer);
    const t = await c.buyMoneyToken({ value: parseEther(valueEth) });
    const r = await t.wait();
    setTx(r.hash);
  }

  return (
    <div style={{ border: "1px solid #ddd", padding: 12, marginBottom: 12 }}>
      <h3>Buy MONEY with ETH</h3>
      <input
        value={valueEth}
        onChange={(e) => setValueEth(e.target.value)}
        className="form-control"
      />{" "}
      <button
        onClick={buy}
        disabled={!address}
        className="btn btn-primary btn-block my-1"
      >
        Buy
      </button>
      {tx && <div>Tx: {tx}</div>}
    </div>
  );
}
