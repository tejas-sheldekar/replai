/**
 * Replai Dashboard — Home Page
 *
 * Overview stats + escalation queue.
 * This is the first screen agents see when they open the dashboard.
 */

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gray-950 text-white p-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
          Replai
        </h1>
        <p className="text-gray-400 mt-1">AI-Powered Customer Support Dashboard</p>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Active Conversations" value="—" color="indigo" />
        <StatCard label="Escalated" value="—" color="amber" />
        <StatCard label="Resolved Today" value="—" color="emerald" />
        <StatCard label="AI Resolution Rate" value="—" color="purple" />
      </div>

      {/* Escalation Queue */}
      <section>
        <h2 className="text-xl font-semibold mb-4">🚨 Escalation Queue</h2>
        <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 text-center text-gray-500">
          <p>No pending escalations</p>
          <p className="text-sm mt-1">Connect your WhatsApp to start receiving messages</p>
        </div>
      </section>
    </main>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  const colorMap: Record<string, string> = {
    indigo: "from-indigo-500/20 to-indigo-500/5 border-indigo-500/30",
    amber: "from-amber-500/20 to-amber-500/5 border-amber-500/30",
    emerald: "from-emerald-500/20 to-emerald-500/5 border-emerald-500/30",
    purple: "from-purple-500/20 to-purple-500/5 border-purple-500/30",
  };

  return (
    <div className={`bg-gradient-to-br ${colorMap[color]} border rounded-xl p-4`}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-gray-400 mt-1">{label}</p>
    </div>
  );
}
