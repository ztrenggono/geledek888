import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import SectionHeader from "../components/common/SectionHeader";
import {
  adminCreateSlot,
  adminDeleteSlot,
  adminExecuteDraw,
  adminPublishDraw,
  adminToggleSlot,
  adminUpdateSlot,
  adminUpdateUserStatus,
  decideFinanceRequest,
  getControlCenterFinance,
  getControlCenterSnapshot,
  resetJackpot,
  saveJackpot,
} from "../api/endpoints";
import { ControlCenterSnapshot, FinanceRequest, SlotGame } from "../types";

const primaryButton =
  "px-3 py-1.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-500";
const secondaryButton =
  "px-3 py-1.5 rounded-xl border border-slate-700 text-sm text-slate-200 hover:bg-slate-800";
const dangerButton =
  "px-3 py-1.5 rounded-xl border border-rose-500/60 text-sm text-rose-300 hover:bg-rose-500/10";
const inputClass =
  "w-full rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500";
const compactInput =
  "w-24 rounded-lg border border-slate-800 bg-slate-900/60 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500";

type FinanceDecision = "approve" | "reject";

const emptySlotForm = {
  name: "",
  slug: "",
  rtpPercentage: 96,
  minBet: 1,
  maxBet: 10,
  currency: "USD",
  reels: 5,
  paylines: 20,
};

const emptyJackpotForm = {
  id: undefined as number | undefined,
  name: "",
  scope: "per_slot" as "per_slot" | "global",
  slotGameId: undefined as number | undefined,
  baseAmount: 1000,
  currentAmount: 1000,
  capAmount: 100000,
  incrementRule: {},
};

const AdminControlCenterPage = () => {
  const [snapshot, setSnapshot] = useState<ControlCenterSnapshot | null>(null);
  const [finance, setFinance] = useState<{
    deposits: FinanceRequest[];
    withdrawals: FinanceRequest[];
  }>({
    deposits: [],
    withdrawals: [],
  });
  const [loading, setLoading] = useState(true);
  const [slotDrafts, setSlotDrafts] = useState<
    Record<number, { rtpPercentage: string; minBet: string; maxBet: string }>
  >({});
  const [slotForm, setSlotForm] = useState(emptySlotForm);
  const [jackpotForm, setJackpotForm] = useState(emptyJackpotForm);
  const [savingSlot, setSavingSlot] = useState(false);
  const [savingJackpot, setSavingJackpot] = useState(false);

  const loadSnapshot = async () => {
    setLoading(true);
    try {
      const data = await getControlCenterSnapshot();
      setSnapshot(data);
      setFinance(data.finance);
    } catch (error) {
      toast.error("Failed to load control center data");
    } finally {
      setLoading(false);
    }
  };

  const refreshFinance = async () => {
    try {
      const queues = await getControlCenterFinance();
      setFinance(queues);
    } catch (error) {
      toast.error("Unable to refresh finance queues");
    }
  };

  useEffect(() => {
    loadSnapshot();
  }, []);

  const handleUserStatus = async (userId: number, status: string) => {
    const reason = window.prompt("Provide a reason for this action") || "";
    try {
      await adminUpdateUserStatus(userId, { status, reason });
      toast.success("User status updated");
      loadSnapshot();
    } catch (error) {
      toast.error("Unable to update user status");
    }
  };

  const updateSlotDraft = (
    slotId: number,
    field: keyof SlotGame,
    value: string,
  ) => {
    setSlotDrafts((prev) => ({
      ...prev,
      [slotId]: {
        rtpPercentage:
          prev[slotId]?.rtpPercentage ??
          snapshot?.slotGames
            .find((g) => g.id === slotId)
            ?.rtpPercentage.toString() ??
          "0",
        minBet:
          prev[slotId]?.minBet ??
          snapshot?.slotGames.find((g) => g.id === slotId)?.minBet.toString() ??
          "0",
        maxBet:
          prev[slotId]?.maxBet ??
          snapshot?.slotGames.find((g) => g.id === slotId)?.maxBet.toString() ??
          "0",
        [field === "rtpPercentage"
          ? "rtpPercentage"
          : field === "minBet"
            ? "minBet"
            : "maxBet"]: value,
      },
    }));
  };

  const handleSlotSave = async (slot: SlotGame) => {
    const draft = slotDrafts[slot.id];
    try {
      await adminUpdateSlot(slot.id, {
        ...slot,
        rtpPercentage: Number(draft?.rtpPercentage ?? slot.rtpPercentage),
        minBet: Number(draft?.minBet ?? slot.minBet),
        maxBet: Number(draft?.maxBet ?? slot.maxBet),
        currency: slot.currency ?? "USD",
      });
      toast.success(`${slot.name} updated`);
      setSlotDrafts((prev) => {
        const next = { ...prev };
        delete next[slot.id];
        return next;
      });
      loadSnapshot();
    } catch (error) {
      toast.error("Unable to update slot game");
    }
  };

  const handleSlotToggle = async (slot: SlotGame) => {
    try {
      await adminToggleSlot(slot.id, !(slot.isActive ?? true));
      toast.success(`${slot.name} ${slot.isActive ? "disabled" : "enabled"}`);
      loadSnapshot();
    } catch (error) {
      toast.error("Unable to toggle slot");
    }
  };

  const handleSlotDelete = async (slotId: number) => {
    if (!window.confirm("Soft-delete this slot game?")) return;
    try {
      await adminDeleteSlot(slotId);
      toast.success("Slot deleted");
      loadSnapshot();
    } catch (error) {
      toast.error("Unable to delete slot");
    }
  };

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSlot(true);
    try {
      await adminCreateSlot({
        ...slotForm,
        rtpPercentage: Number(slotForm.rtpPercentage),
        minBet: Number(slotForm.minBet),
        maxBet: Number(slotForm.maxBet),
      });
      toast.success("Slot created");
      setSlotForm(emptySlotForm);
      loadSnapshot();
    } catch (error) {
      toast.error("Unable to create slot");
    } finally {
      setSavingSlot(false);
    }
  };

  const handleExecuteDraw = async (drawId: number) => {
    try {
      await adminExecuteDraw(drawId);
      toast.success("Draw executed");
      loadSnapshot();
    } catch (error) {
      toast.error("Failed to execute draw");
    }
  };

  const handlePublishDraw = async (drawId: number) => {
    try {
      await adminPublishDraw(drawId);
      toast.success("Winning numbers published");
      loadSnapshot();
    } catch (error) {
      toast.error("Failed to publish draw");
    }
  };

  const handleFinanceDecision = async (
    request: FinanceRequest,
    decision: FinanceDecision,
  ) => {
    const note =
      decision === "reject" ? window.prompt("Reject reason?") || "" : undefined;
    const referenceId =
      decision === "approve"
        ? window.prompt("Reference/Payout ID (optional)") || undefined
        : undefined;
    try {
      await decideFinanceRequest(request.id, {
        decision,
        type: request.type,
        note,
        referenceId,
      });
      toast.success(
        `Request ${decision === "approve" ? "approved" : "rejected"}`,
      );
      refreshFinance();
      loadSnapshot();
    } catch (error) {
      toast.error("Unable to process finance request");
    }
  };

  const handleSaveJackpot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingJackpot(true);
    try {
      await saveJackpot({
        ...jackpotForm,
        baseAmount: Number(jackpotForm.baseAmount),
        currentAmount: Number(jackpotForm.currentAmount),
        capAmount: Number(jackpotForm.capAmount) || undefined,
      });
      toast.success("Jackpot saved");
      setJackpotForm(emptyJackpotForm);
      loadSnapshot();
    } catch (error) {
      toast.error("Unable to save jackpot");
    } finally {
      setSavingJackpot(false);
    }
  };

  const handleResetJackpot = async (id: number) => {
    if (!window.confirm("Reset jackpot to base amount?")) return;
    try {
      await resetJackpot(id);
      toast.success("Jackpot reset");
      loadSnapshot();
    } catch (error) {
      toast.error("Unable to reset jackpot");
    }
  };

  const slotOptions = useMemo(() => snapshot?.slotGames ?? [], [snapshot]);

  if (loading && !snapshot) {
    return (
      <p className="text-slate-400 text-center">Loading control center...</p>
    );
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Admin Control Center"
        description="Single-screen access to core operational controls."
      />
      {snapshot && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <ControlStat
              label="Active Users"
              value={snapshot.stats.activeUsers.toString()}
            />
            <ControlStat
              label="Open Draws"
              value={snapshot.stats.openDraws.toString()}
            />
            <ControlStat
              label="Pending Finance"
              value={snapshot.stats.pendingFinance.toString()}
            />
          </div>

          <section className="space-y-4">
            <SectionHeader title="Account Moderation" />
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-400">
                    <th className="p-2">User</th>
                    <th className="p-2">Role</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.users.map((user) => (
                    <tr key={user.id} className="border-b border-slate-800">
                      <td className="p-2">
                        <p className="font-medium">{user.username}</p>
                        <p className="text-xs text-slate-400">{user.email}</p>
                      </td>
                      <td className="p-2 capitalize">{user.role}</td>
                      <td className="p-2 capitalize">{user.status}</td>
                      <td className="p-2 space-x-2">
                        <button
                          className={secondaryButton}
                          onClick={() => handleUserStatus(user.id, "suspended")}
                        >
                          Suspend
                        </button>
                        <button
                          className={secondaryButton}
                          onClick={() => handleUserStatus(user.id, "banned")}
                        >
                          Ban
                        </button>
                        <button
                          className={primaryButton}
                          onClick={() => handleUserStatus(user.id, "active")}
                        >
                          Restore
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4">
            <SectionHeader
              title="Slot Management"
              description="Update RTP, bet ranges, and availability."
            />
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-400">
                    <th className="p-2">Game</th>
                    <th className="p-2">RTP%</th>
                    <th className="p-2">Min Bet</th>
                    <th className="p-2">Max Bet</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.slotGames.map((slot) => {
                    const draft = slotDrafts[slot.id];
                    return (
                      <tr key={slot.id} className="border-b border-slate-800">
                        <td className="p-2">
                          <p className="font-medium">{slot.name}</p>
                          <p className="text-xs text-slate-400">
                            {slot.theme || "Classic"}
                          </p>
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            className={compactInput}
                            value={draft?.rtpPercentage ?? slot.rtpPercentage}
                            step="0.1"
                            onChange={(e) =>
                              updateSlotDraft(
                                slot.id,
                                "rtpPercentage",
                                e.target.value,
                              )
                            }
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            className={compactInput}
                            value={draft?.minBet ?? slot.minBet}
                            step="0.1"
                            onChange={(e) =>
                              updateSlotDraft(slot.id, "minBet", e.target.value)
                            }
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            className={compactInput}
                            value={draft?.maxBet ?? slot.maxBet}
                            step="0.1"
                            onChange={(e) =>
                              updateSlotDraft(slot.id, "maxBet", e.target.value)
                            }
                          />
                        </td>
                        <td className="p-2">
                          {slot.isActive === false ? "Disabled" : "Enabled"}
                        </td>
                        <td className="p-2 space-x-2">
                          <button
                            className={secondaryButton}
                            onClick={() => handleSlotSave(slot)}
                          >
                            Save
                          </button>
                          <button
                            className={secondaryButton}
                            onClick={() => handleSlotToggle(slot)}
                          >
                            {slot.isActive === false ? "Enable" : "Disable"}
                          </button>
                          <button
                            className={dangerButton}
                            onClick={() => handleSlotDelete(slot.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <form
              onSubmit={handleCreateSlot}
              className="grid gap-3 md:grid-cols-5 rounded-2xl border border-slate-800 p-4"
            >
              <input
                required
                placeholder="Name"
                value={slotForm.name}
                onChange={(e) =>
                  setSlotForm((prev) => ({ ...prev, name: e.target.value }))
                }
                className={`${inputClass} md:col-span-1`}
              />
              <input
                required
                placeholder="Slug"
                value={slotForm.slug}
                onChange={(e) =>
                  setSlotForm((prev) => ({ ...prev, slug: e.target.value }))
                }
                className={`${inputClass} md:col-span-1`}
              />
              <input
                type="number"
                required
                placeholder="RTP"
                value={slotForm.rtpPercentage}
                onChange={(e) =>
                  setSlotForm((prev) => ({
                    ...prev,
                    rtpPercentage: Number(e.target.value),
                  }))
                }
                className={inputClass}
              />
              <input
                type="number"
                required
                placeholder="Min Bet"
                value={slotForm.minBet}
                onChange={(e) =>
                  setSlotForm((prev) => ({
                    ...prev,
                    minBet: Number(e.target.value),
                  }))
                }
                className={inputClass}
              />
              <input
                type="number"
                required
                placeholder="Max Bet"
                value={slotForm.maxBet}
                onChange={(e) =>
                  setSlotForm((prev) => ({
                    ...prev,
                    maxBet: Number(e.target.value),
                  }))
                }
                className={inputClass}
              />
              <button
                type="submit"
                className={`${primaryButton} md:col-span-5`}
                disabled={savingSlot}
              >
                {savingSlot ? "Creating..." : "Create Slot"}
              </button>
            </form>
          </section>

          <section className="space-y-4">
            <SectionHeader
              title="Jackpot Management"
              description="Per-slot or global jackpots."
            />
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                {snapshot.jackpots.map((pool) => (
                  <div
                    key={pool.id}
                    className="rounded-2xl border border-slate-800 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{pool.name}</p>
                        <p className="text-xs text-slate-400 capitalize">
                          {pool.scope}
                        </p>
                        {pool.slotGame && (
                          <p className="text-xs text-slate-400">
                            Slot: {pool.slotGame.name}
                          </p>
                        )}
                      </div>
                      <p className="text-lg font-semibold text-emerald-400">
                        ${pool.currentAmount.toFixed(2)}
                      </p>
                    </div>
                    <div className="mt-2 flex gap-2">
                      <button
                        className={secondaryButton}
                        onClick={() =>
                          setJackpotForm({
                            ...pool,
                            slotGameId: pool.slotGame?.id ?? undefined,
                          } as typeof jackpotForm)
                        }
                      >
                        Edit
                      </button>
                      <button
                        className={secondaryButton}
                        onClick={() => handleResetJackpot(pool.id)}
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <form
                onSubmit={handleSaveJackpot}
                className="space-y-3 rounded-2xl border border-slate-800 p-4"
              >
                <SectionHeader
                  title={jackpotForm.id ? "Edit Jackpot" : "Create Jackpot"}
                  description="Manage jackpot scope, base amount, and caps."
                />
                <input
                  required
                  placeholder="Name"
                  value={jackpotForm.name}
                  onChange={(e) =>
                    setJackpotForm((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
                <select
                  value={jackpotForm.scope}
                  onChange={(e) =>
                    setJackpotForm((prev) => ({
                      ...prev,
                      scope: e.target.value as "per_slot" | "global",
                    }))
                  }
                  className={inputClass}
                >
                  <option value="per_slot">Per Slot</option>
                  <option value="global">Global</option>
                </select>
                {jackpotForm.scope === "per_slot" && (
                  <select
                    value={jackpotForm.slotGameId ?? ""}
                    onChange={(e) =>
                      setJackpotForm((prev) => ({
                        ...prev,
                        slotGameId: e.target.value
                          ? Number(e.target.value)
                          : undefined,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Select slot</option>
                    {slotOptions.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.name}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="number"
                  required
                  placeholder="Base Amount"
                  value={jackpotForm.baseAmount}
                  onChange={(e) =>
                    setJackpotForm((prev) => ({
                      ...prev,
                      baseAmount: Number(e.target.value),
                    }))
                  }
                  className={inputClass}
                />
                <input
                  type="number"
                  required
                  placeholder="Current Amount"
                  value={jackpotForm.currentAmount}
                  onChange={(e) =>
                    setJackpotForm((prev) => ({
                      ...prev,
                      currentAmount: Number(e.target.value),
                    }))
                  }
                  className={inputClass}
                />
                <input
                  type="number"
                  placeholder="Cap Amount"
                  value={jackpotForm.capAmount}
                  onChange={(e) =>
                    setJackpotForm((prev) => ({
                      ...prev,
                      capAmount: Number(e.target.value),
                    }))
                  }
                  className={inputClass}
                />
                <button
                  type="submit"
                  className={`${primaryButton} w-full`}
                  disabled={savingJackpot}
                >
                  {savingJackpot ? "Saving..." : "Save Jackpot"}
                </button>
              </form>
            </div>
          </section>

          <section className="space-y-4">
            <SectionHeader
              title="Draw Manager"
              description="Execute draws and publish winning numbers."
            />
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-400">
                    <th className="p-2">Draw</th>
                    <th className="p-2">Date</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.draws.map((draw) => (
                    <tr key={draw.id} className="border-b border-slate-800">
                      <td className="p-2 font-medium">{draw.name}</td>
                      <td className="p-2">
                        {new Date(draw.drawDate).toLocaleString()}
                      </td>
                      <td className="p-2 capitalize">{draw.status}</td>
                      <td className="p-2 space-x-2">
                        {draw.status === "upcoming" ||
                        draw.status === "open" ? (
                          <button
                            className={secondaryButton}
                            onClick={() => handleExecuteDraw(draw.id)}
                          >
                            Execute
                          </button>
                        ) : null}
                        {draw.status === "drawn" && (
                          <button
                            className={primaryButton}
                            onClick={() => handlePublishDraw(draw.id)}
                          >
                            Publish
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4">
            <SectionHeader
              title="Finance Queue"
              description="Dual-approval workflow for deposits and withdrawals."
            />
            <div className="grid gap-4 md:grid-cols-2">
              <FinanceCard
                title="Withdrawals"
                requests={finance.withdrawals}
                onDecision={handleFinanceDecision}
                emptyLabel="No pending withdrawals"
              />
              <FinanceCard
                title="Deposits"
                requests={finance.deposits}
                onDecision={handleFinanceDecision}
                emptyLabel="No pending deposits"
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
};

const ControlStat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
    <p className="text-xs uppercase tracking-widest text-slate-400">{label}</p>
    <p className="text-2xl font-semibold text-white">{value}</p>
  </div>
);

const FinanceCard = ({
  title,
  requests,
  onDecision,
  emptyLabel,
}: {
  title: string;
  requests: FinanceRequest[];
  onDecision: (request: FinanceRequest, decision: FinanceDecision) => void;
  emptyLabel: string;
}) => (
  <div className="rounded-2xl border border-slate-800 p-4">
    <h3 className="text-lg font-semibold mb-3">{title}</h3>
    {requests.length === 0 ? (
      <p className="text-sm text-slate-400">{emptyLabel}</p>
    ) : (
      <div className="space-y-3">
        {requests.map((req) => (
          <div key={req.id} className="rounded-xl border border-slate-800 p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">${req.amount.toFixed(2)}</p>
                <p className="text-xs text-slate-400">
                  {req.user?.username} • {req.method}
                </p>
              </div>
              <div className="space-x-2">
                <button
                  className={secondaryButton}
                  onClick={() => onDecision(req, "approve")}
                >
                  Approve
                </button>
                <button
                  className={dangerButton}
                  onClick={() => onDecision(req, "reject")}
                >
                  Reject
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Stage{" "}
              {req.approvalStage === "none"
                ? 0
                : req.approvalStage === "stage_one"
                  ? 1
                  : 2}{" "}
              / {req.requiredApprovals}
            </p>
          </div>
        ))}
      </div>
    )}
  </div>
);

export default AdminControlCenterPage;
