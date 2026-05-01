// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract SimpleSwap {
    IERC20 public tokenA;
    IERC20 public tokenB;
    uint256 public oran; // 1 TST = kaç TST2

    address public owner;

    event Swap(address kullanici, uint256 miktarA, uint256 miktarB);

    constructor(address _tokenA, address _tokenB, uint256 _oran) {
        tokenA = IERC20(_tokenA);
        tokenB = IERC20(_tokenB);
        oran = _oran;
        owner = msg.sender;
    }

    function swapAtoB(uint256 miktar) external {
        require(miktar > 0, "Miktar sifirdan buyuk olmali");
        uint256 cikis = miktar * oran;
        require(tokenB.balanceOf(address(this)) >= cikis, "Yetersiz likidite");

        tokenA.transferFrom(msg.sender, address(this), miktar);
        tokenB.transfer(msg.sender, cikis);

        emit Swap(msg.sender, miktar, cikis);
    }

    function likiditeEkle(uint256 miktarB) external {
        tokenB.transferFrom(msg.sender, address(this), miktarB);
    }

    function cek(address token, uint256 miktar) external {
        require(msg.sender == owner, "Sadece owner");
        IERC20(token).transfer(owner, miktar);
    }
}