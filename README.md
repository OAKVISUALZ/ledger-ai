# Ledger AI Payroll Agent

An AI Payroll Bot built for the **Ledger Agent Stack: Build & Show bounty**.
This project demonstrates "Zero to Signed Transaction" (Lane A) / "Build Something Real" (Lane C) by using an AI agent to parse a payroll CSV file, construct deterministic `@ledgerhq/wallet-cli` commands, and securely execute them in sequence. 

The agent acts as a bridge between your HR data (a simple CSV file) and the blockchain. It prepares all the transactions, but the final signing operation is gated by hardware-level constraints (simulated here using the Speculos emulator). The AI never touches your private keys.

## Tech Stack
- **Node.js** with `openai` SDK for intent parsing and tooling
- **Ledger Wallet CLI** (`@ledgerhq/wallet-cli`) for device communication
- **Speculos** for hardware emulation

## Prerequisites

1. **Node.js** v18+
2. **OpenAI API Key**
3. **Docker** or **Python** (to run the Speculos emulator)

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Variables
Copy the example environment file and add your OpenAI API key:
```bash
cp .env.example .env
```
Edit `.env` and set `OPENAI_API_KEY`.

### 3. Start the Speculos Emulator
You must have a Ledger device emulator running for the Wallet CLI to connect to. The CLI automatically defaults to port `5000` (Speculos).

**Using Docker (Recommended):**
```bash
docker run --rm -it -p 5000:5000 -p 40000:40000 ghcr.io/ledgerhq/speculos --model nanosp apps/btc.elf
```
*(Replace `apps/btc.elf` with the appropriate app for the currency you're testing, e.g., Ethereum.)*

**Or using Python:**
```bash
pip install speculos
speculos apps/btc.elf --model nanosp
```

### 4. Run the AI Payroll Agent
Use natural language to command your payroll bot to process a file:

```bash
node index.js "run the payroll from payroll.csv"
```

The agent will:
1. Understand your intent to process payroll.
2. Locate and parse `payroll.csv`.
3. Construct the exact CLI parameters for the first employee.
4. Invoke the Wallet CLI and pause for you to confirm the transaction on the Speculos device screen.
5. After confirmation, it automatically moves to the next employee on the list until the payroll is completed.

## Why this matters (Security Model)

By using the Ledger Agent Stack, DAOs and businesses can automate high-volume operations like payroll without the risk of storing API keys or seed phrases in `.env` files. If this server is compromised, the attacker still cannot drain the treasury because the AI agent only proposes the actions. Hardware enforces the final consent.
