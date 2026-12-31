import React, { useState } from 'react';
import { INDIAN_CITIES } from '../../data/constants';
import { useApp } from '../../store/AppContext';
import { Modal } from '../common/Modal';

export const EditProfileModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { currentUser, updateCurrentUser } = useApp();
  const [name, setName] = useState(currentUser.name);
  const [roleLine, setRoleLine] = useState(currentUser.roleLine);
  const [location, setLocation] = useState(currentUser.location);
  const [bio, setBio] = useState(currentUser.bio);
  const [skillsText, setSkillsText] = useState(currentUser.skills.join(', '));
  const [interestsText, setInterestsText] = useState(currentUser.interests.join(', '));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateCurrentUser({
      name: name.trim(),
      roleLine: roleLine.trim(),
      location,
      bio: bio.trim(),
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      interests: interestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      avatarText: name
        .trim()
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
    });
    onClose();
  };

  return (
    <Modal
      title="Edit profile"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            Save changes
          </button>
        </>
      }
    >
      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="form-row-2">
          <div className="field">
            <label className="field-label" htmlFor="prof-name">
              Full name
            </label>
            <input
              id="prof-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="prof-city">
              City (India)
            </label>
            <select
              id="prof-city"
              className="select"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              {INDIAN_CITIES.filter((c) => c !== 'All India').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="prof-role">
            What you do / explore
          </label>
          <input
            id="prof-role"
            className="input"
            value={roleLine}
            onChange={(e) => setRoleLine(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="prof-bio">
            Bio
          </label>
          <textarea
            id="prof-bio"
            className="textarea"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="prof-interests">
            Interests (comma separated)
          </label>
          <input
            id="prof-interests"
            className="input"
            value={interestsText}
            onChange={(e) => setInterestsText(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="prof-skills">
            Skills &amp; tools (comma separated)
          </label>
          <input
            id="prof-skills"
            className="input"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
};
