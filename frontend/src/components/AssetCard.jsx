import React from "react";

export default function AssetCard({ a, onBuy }) {
  return (
    <div
      style={{ border: "1px solid #eee", padding: 8, margin: 8, width: 250 }}
    >
      {a.image && (
        <img
          src={a.image}
          alt=""
          style={{ width: "100%", height: 140, objectFit: "cover" }}
        />
      )}
      <h4>
        {a.name} #{a.assetId}
      </h4>
      <div>Price: {a.price}</div>
      <div>
        Owner: {a.owner.slice(0, 6)}…{a.owner.slice(-4)}
      </div>
      <button
        className="btn btn-primary"
        onClick={() => onBuy(a)}
        disabled={!a.listed}
      >
        Buy
      </button>
    </div>
  );
}
