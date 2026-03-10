/** Conversation detail with chat thread + AI metadata + takeover */
export default function ConversationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="min-h-screen bg-gray-950 text-white p-6">
      <h1 className="text-2xl font-bold mb-4">Chat Detail</h1>
      <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 text-center text-gray-500">
        <p>Chat thread will display here</p>
      </div>
    </main>
  );
}
