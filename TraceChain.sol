// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title TraceChain
/// @notice Supply chain / product authenticity tracker.
///         Approved manufacturers register products; owners hand them off;
///         anyone can read the full chain of custody.
contract TraceChain {
    // One handoff in a product's journey.
    struct Handoff {
        address from;
        address to;
        uint256 timestamp;
    }

    // One product's permanent record.
    struct Product {
        uint256 id;
        address manufacturer;
        address currentOwner;
        uint256 createdAt; // 0 means "this ID is not registered"
        Handoff[] history;
    }

    address public admin;
    mapping(uint256 => Product) private products;
    mapping(address => bool) public approvedManufacturers;

    event ManufacturerApproved(address indexed manufacturer);
    event ProductRegistered(uint256 indexed id, address indexed manufacturer, uint256 timestamp);
    event ProductTransferred(uint256 indexed id, address indexed from, address indexed to, uint256 timestamp);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    // Whoever deploys the contract becomes the admin.
    constructor() {
        admin = msg.sender;
    }

    /// @notice Admin approves an address to register products.
    function approveManufacturer(address m) external onlyAdmin {
        approvedManufacturers[m] = true;
        emit ManufacturerApproved(m);
    }

    /// @notice An approved manufacturer creates a product record.
    function registerProduct(uint256 id) external {
        require(approvedManufacturers[msg.sender], "Not an approved manufacturer");
        require(products[id].createdAt == 0, "Product already registered");

        Product storage p = products[id];
        p.id = id;
        p.manufacturer = msg.sender;
        p.currentOwner = msg.sender;
        p.createdAt = block.timestamp;

        emit ProductRegistered(id, msg.sender, block.timestamp);
    }

    /// @notice The current owner hands the product to a new owner.
    function transferProduct(uint256 id, address newOwner) external {
        Product storage p = products[id];
        require(p.createdAt != 0, "Product not found");
        require(msg.sender == p.currentOwner, "Not the owner");
        require(newOwner != address(0), "Invalid address");
        require(newOwner != msg.sender, "Cannot transfer to yourself");

        p.history.push(Handoff(msg.sender, newOwner, block.timestamp));
        p.currentOwner = newOwner;

        emit ProductTransferred(id, msg.sender, newOwner, block.timestamp);
    }

    /// @notice Anyone can read a product's summary.
    function getProduct(uint256 id)
        external
        view
        returns (address manufacturer, address currentOwner, uint256 createdAt, uint256 handoffCount)
    {
        Product storage p = products[id];
        require(p.createdAt != 0, "Product not found");
        return (p.manufacturer, p.currentOwner, p.createdAt, p.history.length);
    }

    /// @notice Anyone can read the full chain of custody.
    function getHistory(uint256 id) external view returns (Handoff[] memory) {
        require(products[id].createdAt != 0, "Product not found");
        return products[id].history;
    }
}
