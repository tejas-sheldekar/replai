/** Conversations inbox page — list view with WhatsApp-like UI */
export default function ConversationsPage() {
  return (
    <main className="min-h-screen bg-gray-950 text-white p-6">
      <h1 className="text-2xl font-bold mb-4">Conversations</h1>
      <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 text-center text-gray-500">
        <p>No conversations yet</p>
        <p className="text-sm mt-1">Messages will appear here once connected to WhatsApp</p>
      </div>
    </main>
  );
}
