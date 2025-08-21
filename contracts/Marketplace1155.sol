// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/**
 * Minimal ERC1155 marketplace-style token:
 * - id(0)  = fungible MONEY token (used for pricing & payments)
 * - id(>=1)= unique asset tokens (1 supply each)
 *
 * Gas-saving idea from guideline: put non-critical stuff off-chain (MongoDB).
 */
contract Marketplace1155 is ERC1155, Ownable {
    using Strings for uint256;

    uint256 public constant MONEY = 0;
    uint256 public nextAssetId = 1; // asset ids start at 1

    uint256 public exchangeRate = 1000e18; // 1 ETH/MATIC => 1000 MONEY (18 decimals)
    mapping(address => bool) public airdropped;

    struct Asset {
        uint256 id;
        address owner;
        uint256 price; // price in MONEY token units (18 decimals)
        bool listed;
        string customURI; // simple per-id URI
    }

    mapping(uint256 => Asset) public assets;

    event AssetListed(uint256 indexed id, address indexed owner, uint256 price, string uri);
    event AssetDelisted(uint256 indexed id, address indexed owner);
    event AssetPurchased(uint256 indexed id, address indexed from, address indexed to, uint256 price);
    event Airdrop(address indexed to, uint256 amount);
    event ExchangeRateChanged(uint256 newRate);

    constructor() ERC1155("") Ownable(msg.sender) {
        // nothing
    }

    // OWNER can airdrop (backend uses this to "register" user => proves backend->chain connection)
    function ownerAirdrop(address to, uint256 amount) external onlyOwner {
        _mint(to, MONEY, amount, "");
        emit Airdrop(to, amount);
    }

    // Self-claim airdrop once (1000 MONEY)
    function registerAirdrop() external {
        require(!airdropped[msg.sender], "Already airdropped");
        airdropped[msg.sender] = true;
        _mint(msg.sender, MONEY, 1000e18, "");
        emit Airdrop(msg.sender, 1000e18);
    }

    // Buy MONEY tokens with native coin
    function buyMoneyToken() external payable {
        require(msg.value > 0, "No value");
        uint256 amount = (msg.value * exchangeRate) / 1e18;
        _mint(msg.sender, MONEY, amount, "");
    }

    function setExchangeRate(uint256 newRate) external onlyOwner {
        exchangeRate = newRate;
        emit ExchangeRateChanged(newRate);
    }

    // List/mint a unique asset (creates a new ERC1155 id with supply = 1)
    function listAsset(uint256 priceInMoney, string memory assetURI) external returns (uint256 assetId) {
        assetId = nextAssetId++;
        _mint(msg.sender, assetId, 1, "");
        assets[assetId] = Asset({
            id: assetId,
            owner: msg.sender,
            price: priceInMoney,
            listed: true,
            customURI: assetURI
        });
        emit AssetListed(assetId, msg.sender, priceInMoney, assetURI);
    }

    function setAssetPrice(uint256 assetId, uint256 newPrice) external {
        Asset storage a = assets[assetId];
        require(a.owner == msg.sender, "Not owner");
        a.price = newPrice;
    }

    function setListed(uint256 assetId, bool listed) external {
        Asset storage a = assets[assetId];
        require(a.owner == msg.sender, "Not owner");
        a.listed = listed;
        if (listed) emit AssetListed(assetId, a.owner, a.price, a.customURI);
        else emit AssetDelisted(assetId, a.owner);
    }

    // Buyer must setApprovalForAll(this, true) for MONEY.
// Seller must setApprovalForAll(this, true) for assetId.
function purchaseAsset(uint256 assetId) external {
    Asset storage a = assets[assetId];
    require(a.listed, "Not listed");
    require(a.owner != address(0), "Invalid asset");

    address seller = a.owner;
    address buyer  = msg.sender;
    require(seller != buyer, "Self");

    // ✅ Use external calls so operator = address(this) (the marketplace)
    this.safeTransferFrom(buyer,  seller, MONEY,   a.price, "");
    this.safeTransferFrom(seller, buyer,  assetId, 1,       "");

    a.owner  = buyer;
    a.listed = false;

    emit AssetPurchased(assetId, seller, buyer, a.price);
}


    // Minimal per-id URI
    function uri(uint256 id) public view override returns (string memory) {
        if (id == MONEY) return "ipfs://money-token"; // optional placeholder
        Asset storage a = assets[id];
        if (bytes(a.customURI).length > 0) return a.customURI;
        return string(abi.encodePacked("https://example.com/meta/", id.toString(), ".json"));
    }
}
