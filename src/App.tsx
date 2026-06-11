/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Generator from './components/Generator';
import Chat from './components/Chat';

export default function App() {
  return (
    <div className="flex w-full h-screen bg-slate-100 overflow-hidden font-sans text-slate-900">
      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden relative">
        <Generator />
      </div>

      {/* Sidebar for Chat */}
      <div className="w-1/3 min-w-[320px] max-w-[450px] shadow-2xl relative z-20 border-l border-slate-200 block">
        <Chat />
      </div>
    </div>
  );
}
