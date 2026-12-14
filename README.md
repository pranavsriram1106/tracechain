# TraceChain

Blockchain-based product authenticity and supply chain tracker for medicines and electronics.
Each product gets a record on an Ethereum smart contract. Only manufacturers approved by an admin
can register products, only the current owner can hand a product on, and every handoff is stored
permanently so a buyer can verify the full chain of custody.

## What is in this folder

| Path | Purpose |
|---|---|
| `contracts/TraceChain.sol` | The smart contract |
| `test/TraceChain.test.js` | Automated tests, including attack cases |
| `scripts/deploy.js` | Deploys the contract (local or Sepolia) |
| `frontend/index.html` | Web app: verify, register, transfer, approve, QR code |
| `hardhat.config.js`, `package.json` | Project setup |
| `.env.example` | Template for your Sepolia settings |

## Roles

| Role | Can do |
|---|---|
| Admin (the deployer) | Approve manufacturers |
| Approved manufacturer | Register products |
| Current owner | Transfer a product to a new owner |
| Anyone | Verify a product and read its history (free, no wallet needed) |

## Quick start (local, no wallet needed)

Requires Node.js 18+ (nodejs.org, or `brew install node` on Mac).

```bash
npm install
npx hardhat test
```

All tests should pass.

## Deploy to Sepolia

You can use Remix (easiest) or Hardhat.

### Option A: Remix

1. Install MetaMask (Chrome, Brave or Firefox), create a test-only wallet, switch to Sepolia
   (add it manually from chainlist.org if the network list does not show it), and get test ETH from a faucet.
2. Open remix.ethereum.org, create `contracts/TraceChain.sol`, and paste the contract.
3. Compile with Solidity 0.8.20 or newer.
4. In Deploy and Run, set Environment to **Injected Provider - MetaMask**, then click Deploy and approve.
5. Copy the deployed contract address.

### Option B: Hardhat

1. Copy `.env.example` to `.env` and fill in `PRIVATE_KEY` from a **test-only** wallet
   (MetaMask: account menu, Account details, Show private key). Never use a wallet that holds real money.
2. Run `npm run deploy:sepolia`.
3. Copy the printed contract address.

Check your deployment at `https://sepolia.etherscan.io/address/<your address>`.

## Run the web app

MetaMask does not work reliably on pages opened straight from disk, so serve the folder:

```bash
npm run serve
```

Then open http://localhost:8080 in Chrome, Brave or Firefox.

1. Paste your contract address and click **Connect MetaMask** (the app switches you to Sepolia).
2. As the admin account, use section 5 to approve a manufacturer address.
3. Switch MetaMask to that manufacturer account, reload, and register a product ID in section 3.
4. Transfer it in section 4 to another address (a distributor or retailer).
5. Anyone can paste the ID into section 2 to see the product's details, chain of custody and a QR code.

The QR code encodes a link that opens the page and verifies the product automatically. For links to work
for other people, the page has to be hosted somewhere public (for example GitHub Pages, Netlify or Vercel).

Tip: use three MetaMask accounts (admin, manufacturer, distributor) to demo the whole flow.

## Security notes

- `msg.sender` is the verified signer of each transaction, and every permission check uses it.
- `require` checks run before any state change, so a failed check leaves no partial change.
- Duplicate IDs are rejected, and transfers to the zero address or to yourself are rejected.
- The private key in `.env` is only for a test wallet. `.env` is in `.gitignore`, never upload it.

## Limitations (say these in your viva)

- The blockchain proves the digital record is unaltered. It cannot prove the physical item matches it,
  because a QR code can be copied onto a fake box.
- Trust still rests on the admin and the approved manufacturers. A dishonest approved manufacturer can
  register fake products, and a stolen admin key compromises the whole system.
- Any address can receive a product, so there is no check that the next party is a legitimate distributor.

## Future work

- A distributor role approved by the admin
- Multiple admins or a multi-signature scheme
- Scratch-code verification (hash of a hidden code stored on-chain, marked as used on first entry) to defeat QR cloning
- IPFS storage for product documents, with only the hash on-chain
- Static analysis with Slither
