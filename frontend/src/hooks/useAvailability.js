import { useCallback, useState } from 'react';
import { availabilityApi } from '../services/api';

/**
 * Manages the "add availability" workflow for the dashboard.
 *
 * By design there is no GET-and-render step here: the visible list is
 * built entirely from what each POST /availability response returns,
 * kept in memory. A page refresh clears the in-memory list even though
 * every slot is safely persisted server-side.
 */
export function useAvailability() {
  const [slots, setSlots] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState(null);
  const [generatingLink, setGeneratingLink] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(false);

  // Opt-in escape hatch: pulls everything persisted for this host from the
  // server and replaces the in-memory list with it. Not called
  // automatically on mount — the default view stays "offline" per the
  // original spec — but it means a refresh is never a dead end.
  const loadSaved = useCallback(async () => {
    setLoadingSaved(true);
    setError('');
    try {
      const res = await availabilityApi.list();
      setSlots(res.data.data.availability);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingSaved(false);
    }
  }, []);

  const addSlot = useCallback(async ({ date, startTime, endTime, slotDuration }) => {
    setSaving(true);
    setError('');
    try {
      const res = await availabilityApi.create({ date, startTime, endTime, slotDuration });
      const created = res.data.data.availability;
      setSlots((prev) =>
        [...prev, created].sort((a, b) => {
          if (a.date !== b.date) return new Date(a.date) - new Date(b.date);
          return a.startTime.localeCompare(b.startTime);
        })
      );
      return created;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const removeSlot = useCallback(async (id) => {
    try {
      await availabilityApi.remove(id);
      setSlots((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const generateLink = useCallback(async () => {
    setGeneratingLink(true);
    setError('');
    try {
      const res = await availabilityApi.generateLink();
      setLink(res.data.data.path);
      return res.data.data.path;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setGeneratingLink(false);
    }
  }, []);

  return { slots, addSlot, removeSlot, saving, error, link, generateLink, generatingLink, loadSaved, loadingSaved };
}
