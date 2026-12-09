import { useEffect, useState } from "react";
import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import supplyPhoto from "../assets/home-supplies.jpg";
import { useAuth } from "../contexts/authContext/useAuth";
import { watchUserProfile } from "../firebase/profiles";
import "./Home.css";

// The three parts of the relay, in order. Each one says who it is for and which page it
// happens on. accountTypes lists the profile account types whose part it is.
const STEPS = [
    {
        accountTypes: ["hospital", "ngo"],
        who: "Hospitals and NGOs",
        title: "Ask for supplies",
        text: "Post what you need and follow the request until it arrives.",
        action: "Request supplies",
        to: "/ngo",
    },
    {
        accountTypes: ["donor"],
        who: "Donors",
        title: "Give supplies",
        text: "List what you can spare and send it to a request that needs it.",
        action: "Donate supplies",
        to: "/inventory",
    },
    {
        accountTypes: ["volunteer"],
        who: "Volunteers",
        title: "Deliver them",
        text: "Pick a shift to transport or deliver supplies.",
        action: "Find a shift",
        to: "/volunteer/signup",
    },
];

// The main button when the profile has no account type or could not be read.
const DEFAULT_ACTION = { action: "See supplies and requests", to: "/ngo" };

function Home() {
    const { currentUser } = useAuth();
    const uid = currentUser?.uid;
    // undefined while the profile is still loading, null when there is none.
    const [profile, setProfile] = useState(undefined);

    useEffect(() => {
        if (!uid) return;
        return watchUserProfile(uid, setProfile);
    }, [uid]);

    const profileLoaded = profile !== undefined;
    // The part of the relay that matches this user's account type, if there is one.
    const ownStep = STEPS.find((step) => step.accountTypes.includes(profile?.accountType));
    const mainAction = ownStep || DEFAULT_ACTION;

    return (
        <Container className="home_container">
            <section className="home_hero" aria-labelledby="home-title">
                <div className="home_hero_copy">
                    <p className="home_greeting">
                        {profile?.name ? `Welcome back, ${profile.name}` : "Welcome to MedRelay"}
                    </p>
                    <h1 id="home-title">Connecting communities, one relay at a time.</h1>
                    <p className="home_mission">
                        We cut medical waste by getting unused supplies to the hospitals, NGOs and
                        communities that need them.
                    </p>
                    {/* The button waits for the profile so its label never changes under the cursor. */}
                    <div className="home_hero_action">
                        {profileLoaded && (
                            <Link className="btn btn-primary home_action_button" to={mainAction.to}>
                                {mainAction.action} <span aria-hidden="true">→</span>
                            </Link>
                        )}
                    </div>
                </div>
                <figure className="home_hero_photo">
                    <img src={supplyPhoto}
                        alt="A volunteer hands a box of face masks to a man while others pack supplies behind them" />
                </figure>
            </section>

            <section className="home_help" aria-labelledby="home-help-title">
                <h2 id="home-help-title">How would you like to help?</h2>
                <p className="home_help_intro">MedRelay works like a relay. Pick the part that fits you.</p>
                <ol className="home_steps">
                    {STEPS.map((step, index) => (
                        <li key={step.title}>
                            <Link className={step === ownStep ? "home_step home_step_own" : "home_step"} to={step.to}>
                                {step === ownStep && <span className="home_step_badge">Your part</span>}
                                <span className="home_step_top">
                                    <span className="home_step_number">{index + 1}</span>
                                    <span className="home_step_who">{step.who}</span>
                                </span>
                                <h3>{step.title}</h3>
                                <p>{step.text}</p>
                                <strong>{step.action} <span aria-hidden="true">→</span></strong>
                            </Link>
                        </li>
                    ))}
                </ol>
            </section>

            <nav className="home_more" aria-label="More on MedRelay">
                <Link to="/map">See where help is needed <span aria-hidden="true">→</span></Link>
                <Link to="/people">Find people and organizations <span aria-hidden="true">→</span></Link>
            </nav>
        </Container>
    );
}

export default Home;
