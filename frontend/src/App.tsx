import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUSDC, formatDistanceToNow, shortAddr } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "postBounty", type: "function", stateMutability: "payable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "submit", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "submission", type: "string" }], outputs: [] },
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "cancel", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getBounty", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "poster", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "reward", type: "uint256" }, { name: "submitter", type: "address" }, { name: "submission", type: "string" }, { name: "status", type: "uint8" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "tuple[]", components: [{ name: "poster", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "reward", type: "uint256" }, { name: "submitter", type: "address" }, { name: "submission", type: "string" }, { name: "status", type: "uint8" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyBounties", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "totalBounties", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#fcd34d";
const STATUS = ["Open", "Submitted", "Completed", "Cancelled"];
const STATUS_COLORS = ["#4ade80", "#fbbf24", "#818cf8", "#64748b"];

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"browse" | "post">("browse");
  const [bountyId, setBountyId] = useState("");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [reward, setReward] = useState("0.01");
  const [submission, setSubmission] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalBounties" });
  const { data: recent, refetch: refetchRecent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(10)] });
  const { data: bountyData, refetch: refetchBounty } = useReadContract({ address: ADDR, abi: ABI, functionName: "getBounty", args: bountyId ? [BigInt(bountyId)] : undefined, query: { enabled: !!bountyId } });

  useEffect(() => { if (isSuccess) { refetch(); refetchRecent(); refetchBounty(); setTitle(""); setDesc(""); setSubmission(""); setTxHash(undefined); } }, [isSuccess]);

  const bounties = (recent as any[]) ?? [];
  const totalNum = Number(total ?? 0);
  const b = bountyData as any;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>💰 BountyBoard</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} bounties posted</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["browse", "post"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#000", fontWeight: 600, fontSize: 13 }}>
              {t === "browse" ? "Browse Bounties" : "Post Bounty"}
            </button>
          ))}
        </div>

        {tab === "browse" && (
          <div>
            <input value={bountyId} onChange={e => setBountyId(e.target.value)} placeholder="Jump to bounty ID..." type="number" style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 12 }} />
            {b && (
              <div style={{ background: "#1e293b", borderRadius: 12, padding: 18, marginBottom: 12, borderLeft: `3px solid ${STATUS_COLORS[b.status]}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <div style={{ fontWeight: 700, color: "#e2e8f0", fontSize: 15 }}>{b.title}</div>
                  <span style={{ fontSize: 11, color: STATUS_COLORS[b.status] }}>{STATUS[b.status]}</span>
                </div>
                <div style={{ fontSize: 13, color: "#64748b", marginBottom: 8 }}>{b.description}</div>
                <div style={{ fontSize: 14, color: ACCENT, fontWeight: 700, marginBottom: 10 }}>💰 {formatUSDC(b.reward)} USDC reward</div>
                {b.status === 1 && <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 8 }}>Submission: {b.submission}</div>}
                <div style={{ display: "flex", gap: 8 }}>
                  {b.status === 0 && address && b.poster.toLowerCase() !== address.toLowerCase() && (
                    <div style={{ flex: 1 }}>
                      <input value={submission} onChange={e => setSubmission(e.target.value)} placeholder="Your submission / proof..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 6, padding: "7px 10px", color: "#e2e8f0", fontSize: 12, boxSizing: "border-box", marginBottom: 6 }} />
                      <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "submit", args: [BigInt(bountyId), submission] }, { onSuccess: h => setTxHash(h) })} disabled={!submission || isPending} style={{ padding: "6px 14px", background: ACCENT, color: "#000", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Submit</button>
                    </div>
                  )}
                  {b.status === 1 && address && b.poster.toLowerCase() === address.toLowerCase() && (
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "approve", args: [BigInt(bountyId)] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "6px 14px", background: "#4ade80", color: "#000", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Approve & Pay</button>
                  )}
                  {b.status === 0 && address && b.poster.toLowerCase() === address.toLowerCase() && (
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "cancel", args: [BigInt(bountyId)] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "6px 14px", background: "#ef444422", color: "#ef4444", border: "1px solid #ef444444", borderRadius: 6, cursor: "pointer", fontSize: 12 }}>Cancel</button>
                  )}
                </div>
              </div>
            )}
            {bounties.map((bnt: any, i: number) => (
              <div key={i} onClick={() => setBountyId((totalNum - 1 - i).toString())} style={{ background: "#1e293b", borderRadius: 10, padding: "12px 14px", marginBottom: 8, cursor: "pointer", borderLeft: `2px solid ${STATUS_COLORS[bnt.status]}` }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <div style={{ fontWeight: 600, color: "#e2e8f0", fontSize: 13 }}>{bnt.title}</div>
                  <span style={{ fontSize: 13, color: ACCENT, fontWeight: 700 }}>{formatUSDC(bnt.reward)}</span>
                </div>
                <div style={{ fontSize: 11, color: STATUS_COLORS[bnt.status], marginTop: 4 }}>{STATUS[bnt.status]}</div>
              </div>
            ))}
          </div>
        )}

        {tab === "post" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Bounty title" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box", marginBottom: 10 }} />
                <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Describe the task and requirements..." rows={3} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 12 }} />
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Reward (USDC)</div>
                  <input value={reward} onChange={e => setReward(e.target.value)} type="number" step="0.001" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "postBounty", args: [title, desc], value: parseEther(reward) }, { onSuccess: h => setTxHash(h) })} disabled={!title || !desc || isPending} style={{ width: "100%", padding: 12, background: title && desc ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: title && desc ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Posting..." : isSuccess ? "✅ Posted!" : `💰 Post Bounty — ${reward} USDC`}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
