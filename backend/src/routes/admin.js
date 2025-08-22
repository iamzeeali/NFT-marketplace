import express from "express";
import User from "../models/User.js";
import { getContract } from "../eth/contract.js";
import { ethers } from "ethers";

const router = express.Router();

// POST /api/admin/register  { address }
router.post("/register", async (req, res) => {
  console.log(req.body);
  try {
    const { address } = req.body;
    if (!ethers.isAddress(address))
      return res.status(400).json({ error: "Bad address" });

    const { contract } = getContract();
    const tx = await contract.ownerAirdrop(
      address,
      ethers.parseUnits("1000", 18)
    );
    await tx.wait();

    await User.updateOne({ address }, { address }, { upsert: true });
    res.json({ ok: true, txHash: tx.hash });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;
