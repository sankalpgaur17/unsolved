// Microsoft Clarity: visitor numbers, heatmaps and recordings. The project ID is public. Empty means off.
export const clarityId = (process.env.CLARITY_ID || "").replace(/\W/g, "");
// Runs on the live site only, never on the admin page, and not for pages the browser merely prepares in advance.
export const clarityScript = `(function(){if(location.hostname!=="unsolved.live"||location.pathname.indexOf("/admin")===0)return;function go(){window.clarity=window.clarity||function(){(clarity.q=clarity.q||[]).push(arguments)};var s=document.createElement("script");s.async=true;s.src="https://www.clarity.ms/tag/${clarityId}";document.head.appendChild(s)}document.prerendering?document.addEventListener("prerenderingchange",go,{once:true}):go()})()`;
