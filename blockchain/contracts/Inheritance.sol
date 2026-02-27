// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract Inheritance is Ownable {
    uint256 public lastCheckIn;
    uint256 public inactivityPeriod;

    constructor(uint256 _inactivityPeriod) Ownable(msg.sender) {
        lastCheckIn = block.timestamp;
        inactivityPeriod = _inactivityPeriod;
    }

    function checkIn() public onlyOwner {
        lastCheckIn = block.timestamp;
    }
    
    // We will add Nominee and Guardian logic in Part 2
}