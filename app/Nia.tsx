import dynamic from "next/dynamic";
import { useRef, useState, type RefObject } from "react";
import { asset } from "./showcase";

const Avatar = dynamic(() => import("./Avatar"), { ssr: false });

export function Nia({
  voice,
}: {
  voice?: RefObject<AnalyserNode | "browser" | null>;
}) {
  const silent = useRef(null);
  // Only an explicit failure should fetch the portrait.
  const [live, ready] = useState<boolean | null>(null);
  if (live === false)
    return (
      <img
        src={asset("interviewer.webp")}
        width={720}
        height={720}
        alt="Nia, a fictional AI interviewer"
      />
    );
  return (
    <>
      <Avatar voice={voice ?? silent} ready={ready} />
      {live === null && (
        <span className="niaLoading" role="status">Loading Nia…</span>
      )}
    </>
  );
}
