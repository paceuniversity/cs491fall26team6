import { useState } from "react";
import { Button, Form } from "react-bootstrap";
import { ACCOUNT_TYPE_LABELS, doCreateUserProfile, doUpdateUserProfile } from "../../firebase/profiles";

// The form a user fills in to change their own profile. When isNew is true the account never had
// a profile, so the form creates one and saves email with it.
// onSaved receives the new values after a successful save; onCancel closes the form without saving.
function ProfileEditForm({ profile, isNew = false, email = "", onSaved, onCancel }) {
    const [name, setName] = useState(profile.name || "");
    const [organization, setOrganization] = useState(profile.organization || "");
    const [accountType, setAccountType] = useState(profile.accountType || "");
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        if (isSaving) return;

        const trimmedName = name.trim();
        if (!trimmedName) {
            setError("Please enter your name.");
            return;
        }

        const changes = {
            name: trimmedName,
            organization: organization.trim(),
            accountType,
        };

        setIsSaving(true);
        setError("");
        try {
            if (isNew) {
                await doCreateUserProfile(profile.uid, { ...changes, email });
            } else {
                await doUpdateUserProfile(profile.uid, changes);
            }
            onSaved(changes);
        } catch (err) {
            console.error("Error saving profile:", err);
            setError("Unable to save your profile. Please try again.");
            setIsSaving(false);
        }
    }

    return (
        <Form onSubmit={handleSubmit} className="text-start">
            <Form.Group className="mb-3" controlId="profileName">
                <Form.Label>Name</Form.Label>
                <Form.Control
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                />
            </Form.Group>

            <Form.Group className="mb-3" controlId="profileOrganization">
                <Form.Label>Organization (optional)</Form.Label>
                <Form.Control
                    type="text"
                    autoComplete="organization"
                    maxLength={100}
                    value={organization}
                    onChange={(event) => setOrganization(event.target.value)}
                />
            </Form.Group>

            <Form.Group className="mb-3" controlId="profileAccountType">
                <Form.Label>Account type</Form.Label>
                <Form.Select
                    required
                    value={accountType}
                    onChange={(event) => setAccountType(event.target.value)}
                >
                    <option value="">Choose an account type</option>
                    {Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                    ))}
                </Form.Select>
            </Form.Group>

            {error && <p role="alert" className="text-danger mb-3">{error}</p>}

            <div className="d-flex gap-2">
                <Button type="submit" disabled={isSaving}>
                    {isSaving ? "Saving..." : isNew ? "Create profile" : "Save changes"}
                </Button>
                <Button type="button" variant="outline-secondary" onClick={onCancel} disabled={isSaving}>
                    Cancel
                </Button>
            </div>
        </Form>
    );
}

export default ProfileEditForm;
