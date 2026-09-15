const fs = require('fs');
let code = fs.readFileSync('src/components/LoginView.tsx', 'utf8');

code = code.replace(
  /interface LoginViewProps \{/,
  "interface LoginViewProps {\n  onBackToLanding?: () => void;"
);

code = code.replace(
  /export const LoginView: React\.FC<LoginViewProps> = \(\{ onSuccess \}\) => \{/,
  "export const LoginView: React.FC<LoginViewProps> = ({ onSuccess, onBackToLanding }) => {"
);

code = code.replace(
  /div className="max-w-md w-full mx-auto flex items-center justify-end z-10"/,
  `div className="max-w-md w-full mx-auto flex items-center justify-between z-10">
        {onBackToLanding && (
          <button
            onClick={onBackToLanding}
            className="flex items-center gap-1.5 rounded-2xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all hover:bg-neutral-50 cursor-pointer"
          >
            ← {isBR ? 'Voltar' : 'Back'}
          </button>
        )}
        <div className="flex items-center justify-end flex-1"`
);

// We need to make sure the closing tag matches since I changed the structure of the header a bit.
fs.writeFileSync('src/components/LoginView.tsx', code);
