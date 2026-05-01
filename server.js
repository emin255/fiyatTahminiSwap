require('dotenv').config({ path: '.env.local' });
const express = require('express');
const { ethers } = require('ethers');

const app = express();
app.use(express.json());

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

const SWAP_ABI = [
  "function swapAtoB(uint256 miktar) external",
];

const swapKontrat = new ethers.Contract(
  process.env.SWAP_KONTRAT_ADRESI,
  SWAP_ABI,
  wallet
);

app.post('/api/swap', async (req, res) => {
  try {
    const { sinyal, miktar } = req.body;
    
    if (sinyal !== 'UP') {
      return res.json({ mesaj: 'Swap yapılmadı, sinyal: ' + sinyal });
    }

    const miktarWei = ethers.parseUnits(miktar.toString(), 18);
    
    // Önce approve
    const tokenA = new ethers.Contract(
      process.env.TOKEN_A_ADRESI,
      ["function approve(address spender, uint256 amount) external returns (bool)"],
      wallet
    );
    
    const approveTx = await tokenA.approve(process.env.SWAP_KONTRAT_ADRESI, miktarWei);
    await approveTx.wait();
    
    // Sonra swap
    const swapTx = await swapKontrat.swapAtoB(miktarWei);
    await swapTx.wait();
    
    res.json({ mesaj: 'Swap başarılı', tx: swapTx.hash });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

app.listen(3002, () => console.log('Swap server 3002de çalışıyor'));