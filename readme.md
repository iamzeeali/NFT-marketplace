# Used-Assets Marketplace — Bare-Minimum PoC

## What this demonstrates

- Simple online marketplace for **used assets**.
- **Native money token** (ERC‑1155 id 0) used for transactions.
- **Airdrop 1000 tokens on registration** (backend → contract proves server-to-chain connectivity).
- Users can **buy tokens with ETH/MATIC**.
- Each listed asset mints a unique **ERC‑1155 asset token** (1 supply).
- **Purchase** transfers MONEY from buyer→seller and the asset token seller→buyer.
- **Ownership history** saved in **MongoDB** (off-chain to minimize gas).
- **Stack:** React (UI), Node/Express (backend), Solidity (ERC‑1155), MongoDB.

## Prereqs

- Node 18+
- Local MongoDB running at `mongodb://127.0.0.1:27017`
- MetaMask
- (For local chain) Hardhat

## 1) Install

```bash
# in project root
npm i
npm run compile
```
