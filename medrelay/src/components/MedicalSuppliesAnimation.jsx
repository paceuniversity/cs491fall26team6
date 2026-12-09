import { useId, useState } from "react";
import "./MedicalSuppliesAnimation.css";

export default function MedicalSuppliesAnimation({ reducedMotion = false }) {
    const titleId = useId();
    const [paused, setPaused] = useState(false);
    return <figure className={`medical-supplies-scene${paused || reducedMotion ? " is-paused" : ""}`}>
        <div className="medical-supplies-scene-label">Care starts with supplies</div>
        <svg viewBox="0 0 440 300" role="img" aria-labelledby={titleId}>
            <title id={titleId}>A first-aid kit, bandages, a surgical mask, and a medical supply delivery box</title>
            <circle cx="228" cy="146" r="113" fill="#e2effb" />
            <circle cx="228" cy="146" r="136" fill="none" stroke="#c2d9ed" strokeDasharray="4 9" />
            <ellipse cx="225" cy="268" rx="161" ry="13" fill="#d6e6f3" />
            <g className="medical-supplies-kit">
                <rect x="165" y="94" width="57" height="28" rx="9" fill="none" stroke="#3975a6" strokeWidth="9" />
                <rect x="112" y="115" width="167" height="126" rx="19" fill="#fbfdff" stroke="#83aecd" strokeWidth="2" />
                <path d="M113 153h165" stroke="#d8e8f4" strokeWidth="2" />
                <rect x="128" y="140" width="15" height="26" rx="4" fill="#7fa9c9" />
                <rect x="248" y="140" width="15" height="26" rx="4" fill="#7fa9c9" />
                <circle cx="196" cy="192" r="30" fill="#e0f2ed" />
                <path d="M196 175v34m-17-17h34" stroke="#37816f" strokeWidth="12" />
            </g>
            <g className="medical-supplies-mask">
                <path d="M76 96C28 64 27 138 76 130m81-34c49-32 49 42 0 34" fill="none" stroke="#6595b8" strokeWidth="4" />
                <path d="M69 83q46-17 92 0v54q-46 26-92 0Z" fill="#addef0" stroke="#6595b8" strokeWidth="2" />
                <path d="M80 98h70m-70 13h70m-70 13h70" stroke="#eafaff" strokeWidth="4" strokeLinecap="round" />
            </g>
            <g className="medical-supplies-bandage">
                <g transform="rotate(32 325 82)">
                    <rect x="273" y="61" width="104" height="43" rx="21" fill="#f4ddbd" stroke="#c7a781" strokeWidth="2" />
                    <rect x="308" y="65" width="34" height="35" rx="5" fill="#fff0d9" />
                    <path d="M288 76h1m-1 12h1m72-12h1m-1 12h1" stroke="#bc9a73" strokeWidth="4" strokeLinecap="round" />
                </g>
            </g>
            <g>
                <path d="m269 189 60-21 62 21-61 23Z" fill="#dbb88e" stroke="#b48d64" strokeWidth="2" />
                <path d="m269 189 61 23v64l-61-24Z" fill="#ead0af" stroke="#b48d64" strokeWidth="2" />
                <path d="m330 212 61-23v64l-61 23Z" fill="#cda67c" stroke="#b48d64" strokeWidth="2" />
                <path d="m295 180 61 23v25l14-5v-25l-61-23Z" fill="#faf1df" />
                <path d="M287 215v23m-10-15 20 8" stroke="#fffdf7" strokeWidth="7" />
            </g>
            <g className="medical-supplies-spark" fill="#77acb9">
                <path d="M237 37v14m-7-7h14M53 185v12m-6-6h12" stroke="currentColor" strokeWidth="2" />
                <circle cx="393" cy="138" r="4" /><circle cx="102" cy="233" r="3" />
            </g>
        </svg>
        <figcaption>
            <span>Medical kits · Bandages · Protective supplies</span>
            {!reducedMotion && <button type="button" onClick={() => setPaused((value) => !value)} aria-pressed={paused}
                aria-label={paused ? "Resume supply animation" : "Pause supply animation"}>{paused ? "Play" : "Pause"}</button>}
        </figcaption>
    </figure>;
}
