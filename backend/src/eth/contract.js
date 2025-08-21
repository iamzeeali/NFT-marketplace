import { ethers } from 'ethers';
import { RPC_URL, PRIVATE_KEY, CONTRACT_ADDRESS } from '../config.js';
import artifact from './abi.json' assert { type: 'json' };

const abi = artifact.abi; // <-- THIS is the array ethers needs

let provider, wallet, contract;

export function getContract() {
    if (!contract) {
        provider = new ethers.JsonRpcProvider(RPC_URL);
        wallet = new ethers.Wallet(PRIVATE_KEY, provider);
        contract = new ethers.Contract(CONTRACT_ADDRESS, abi, wallet);
    }
    return { provider, wallet, contract };
}
