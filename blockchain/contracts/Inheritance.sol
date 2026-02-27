// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract Inheritance is Ownable {
    uint256 public lastCheckIn;
    uint256 public inactivityPeriod;

    // Mapping to store nominee shares (e.g., nominee_address => percentage)
    mapping(address => uint256) public nominees;
    address[] public nomineeList;

    constructor(uint256 _inactivityPeriod) Ownable(msg.sender) {
        lastCheckIn = block.timestamp;
        inactivityPeriod = _inactivityPeriod;
    }

    function checkIn() public onlyOwner {
        lastCheckIn = block.timestamp;
    }

    // New: Nominees can call this to withdraw if owner is inactive
    function claimInheritance() public {
        require(block.timestamp > lastCheckIn + inactivityPeriod, "Owner is still active");
        uint256 share = nominees[msg.sender];
        require(share > 0, "You are not a registered nominee");
        
        // Logical placeholder for asset transfer
        // In a real scenario, this would trigger an ERC20/ETH transfer
        nominees[msg.sender] = 0; // Prevent double claims
    }

    function isUserInactive() public view returns (bool) {
        return (block.timestamp > lastCheckIn + inactivityPeriod);
    }
}