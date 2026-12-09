import { useSyncExternalStore } from 'react';
import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import volunteerVideo from '../assets/volunteer-medical.mp4';
import "./Volunteer.css";

function subscribeToMotionPreference(onChange) {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    preference.addEventListener('change', onChange);
    return () => preference.removeEventListener('change', onChange);
}

function Volunteer() {
    const reducedMotion = useSyncExternalStore(subscribeToMotionPreference,
        () => window.matchMedia('(prefers-reduced-motion: reduce)').matches, () => true);

    return (
        <Container className="volunteer-container">
            <section className="volunteer-hero" aria-labelledby="volunteer-title">
                <div className="volunteer-hero-copy">
                    <p className="volunteer-eyebrow">MedRelay volunteers</p>
                    <h1 id="volunteer-title">A little of your time.<br />A lot of good.</h1>
                    <p>Help supplies reach the people who need them. Find a shift, lend a hand, and be part of a community that shows up.</p>
                    <Link className="btn btn-primary volunteer-browse" to="/volunteer/signup">Browse available shifts <span aria-hidden="true">↗</span></Link>
                    <Link className="volunteer-history-link" to="/volunteer/signup?view=completed">View my completed history <span aria-hidden="true">→</span></Link>
                </div>
                <figure className="volunteer-hero-video">
                    <video src={volunteerVideo}
                        aria-label="Volunteers packing medical supplies"
                        autoPlay={!reducedMotion} muted loop playsInline
                        controls={reducedMotion} preload="metadata" />
                    <figcaption>Medical supplies. Community care.</figcaption>
                </figure>
            </section>
            <nav className="volunteer-paths" aria-label="Your volunteering">
                <Link to="/volunteer/signup"><span className="volunteer-path-number">01 / FIND A SHIFT</span><h2>Where can you help?</h2><p>Explore transport, delivery, and community opportunities.</p><strong>Browse shifts →</strong></Link>
                <Link to="/volunteer/signup?view=upcoming"><span className="volunteer-path-number">02 / YOUR COMMITMENTS</span><h2>Ready for your next shift?</h2><p>Manage your signups and mark a shift complete when you finish.</p><strong>My signed-up shifts →</strong></Link>
                <Link to="/volunteer/signup?view=completed"><span className="volunteer-path-number">03 / YOUR CONTRIBUTION</span><h2>See the help you’ve given.</h2><p>Review completed shifts or correct an accidental completion.</p><strong>Completed history →</strong></Link>
            </nav>
        </Container>
    );
}

export default Volunteer;
