/** OTP login page */
export default function AuthPage() {
  return (
    <main className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="bg-gray-900 rounded-2xl border border-gray-800 p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-white mb-2 text-center">
          <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            Replai
          </span>
        </h1>
        <p className="text-gray-400 text-center mb-6">Sign in with your phone number</p>

        <div className="space-y-4">
          <input
            type="tel"
            placeholder="Phone number (+91...)"
            className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
          />
          <button className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-colors">
            Send OTP via WhatsApp
          </button>
        </div>
      </div>
    </main>
  );
}
