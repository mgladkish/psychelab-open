export const THEME_STORAGE_KEY = "psychelab.ui.theme";

const themeScript = `(function(){var t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';try{var s=localStorage.getItem('${THEME_STORAGE_KEY}');if(s==='light'||s==='dark'){t=s;}}catch(e){}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}());`;

type ThemeScriptProps = {
  nonce?: string | undefined;
};

/** Applies the saved preference before paint, otherwise follows the system. */
export function ThemeScript({ nonce }: ThemeScriptProps) {
  return (
    <script
      dangerouslySetInnerHTML={{ __html: themeScript }}
      nonce={nonce}
      suppressHydrationWarning
    />
  );
}
