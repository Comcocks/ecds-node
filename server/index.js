const express = require("express");
const app = express();
const cors = require("cors");
const port = 3042;

const keccak256 = require("ethereum-cryptography/keccak.js").keccak256;
const secp256k1 = require("ethereum-cryptography/secp256k1").secp256k1;

app.use(cors());
app.use(express.json());

const balances = {
    "02559a9b079534eba4b5015c7b3a2c45408edd70fe3c14c578f10aa8c23c889f87": 100,
    "026a7b6e361d0ee5050b0e5d14c35db648ad7ab06cb3f4e39531d10695a33a383b": 50,
    "03e99a43f288e2ddd061e929364b9d5ff658d5d33ed6fedc5847fab2c13674a4ae": 75,
};

app.get("/balance/:address", (req, res) => {
    const { address } = req.params;
    const balance = balances[address] || 0;
    res.send({ balance });
});

app.post("/send", (req, res) => {
    const transaction = req.body;
    console.log(transaction);
    const { sender, recipient, amount, hexSign } = transaction;
    if (!Number.isSafeInteger(amount) || amount <= 0 ||
        typeof sender !== "string" || !/^(02|03)[0-9a-f]{64}$/.test(sender) ||
        typeof recipient !== "string" || !/^(02|03)[0-9a-f]{64}$/.test(recipient) ||
        typeof hexSign !== "string" || !/^[0-9a-fA-F]{128}$/.test(hexSign)) {
        return res.status(400).send({ message: "Invalid transaction!" });
    }
    const transactionHash = keccak256(new TextEncoder().encode(JSON.stringify({ sender, amount, recipient })));
    const isSigned = secp256k1.verify(hexSign, transactionHash, sender);
    console.log("Is signed: ", isSigned);
    if (isSigned) {
        setInitialBalance(sender);
        setInitialBalance(recipient);

        if (balances[sender] < amount) {
            res.status(400).send({ message: "Not enough funds!" });
        } else {
            balances[sender] -= amount;
            balances[recipient] += amount;
            res.send({ balance: balances[sender] });
        }
    }
    else {
        res.status(400).send({ message: "Not signed!" });
    }
})

app.listen(port, () => {
    console.log(`Listening on port ${port}!`);
});

function setInitialBalance(address) {
    if (!balances[address]) {
        balances[address] = 0;
    }
}
