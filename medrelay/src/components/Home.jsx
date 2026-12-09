import { useEffect, useState } from "react";
import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import supplyPhoto from "../assets/home-supplies.jpg";
import { useAuth } from "../contexts/authContext/useAuth";
import { watchUserProfile } from "../firebase/profiles";
import "./Home.css";

// The main button in the top section, picked by the account type on the user's profile.
const MAIN_ACTIONS = {
    hospital: { label: "Request supplies", to: "/ngo" },
    ngo: { label: "Request supplies", to: "/ngo" },
    donor: { label: "Donate supplies", to: "/inventory" },
    volunteer: { label: "Find a shift", to: "/volunteer/signup" },
};

// Used when the profile has no account type or could not be read.
const DEFAULT_ACTION = { label: "See supplies and requests", to: "/ngo" };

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
    const action = MAIN_ACTIONS[profile?.accountType] || DEFAULT_ACTION;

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
                            <Link className="btn btn-primary home_action_button" to={action.to}>
                                {action.label} <span aria-hidden="true">→</span>
                            </Link>
                        )}
                    </div>
                </div>
                <figure className="home_hero_photo">
                    <img src={supplyPhoto}
                        alt="A volunteer hands a box of face masks to a man while others pack supplies behind them" />
                </figure>
            </section>
        </Container>
    );
}

export default Home;
