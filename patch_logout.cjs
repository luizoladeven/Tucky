const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

code = code.replace(/\{\/\* USER LOGIN & SESSION CARD \*\/\}[\s\S]*?<\/div>\s*<\/div>\s*\)\}/, 
`{/* USER LOGIN & SESSION CARD */}
            <div className="rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-rose-100">
                    <LogIn size={18} className="text-rose-800" />
                  </div>
                  <div>
                    <div className="text-xs font-black text-neutral-900">
                      {isBR ? 'Sair da Conta' : 'Sign Out'}
                    </div>
                    <div className="text-[10px] text-neutral-500 font-semibold">
                      {isBR ? 'Desconectar deste dispositivo' : 'Disconnect from this device'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('tucky_auth_user');
                    window.location.reload();
                  }}
                  className="flex items-center gap-1.5 rounded-xl border-2 border-black bg-rose-500 px-3 py-1.5 text-xs font-black text-white shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-rose-600 cursor-pointer"
                >
                  <span>{isBR ? 'Sair' : 'Logout'}</span>
                </button>
              </div>
            </div>`);

fs.writeFileSync('src/components/SettingsView.tsx', code);
