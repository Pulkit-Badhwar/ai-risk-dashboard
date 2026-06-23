import { useState, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import { IncidentStatus } from '../types';
import { updateIncidentStatus } from '../api/incidents';
import StatusBadge from './StatusBadge';

const STATUSES: IncidentStatus[] = ['OPEN', 'INVESTIGATING', 'RESOLVED'];

const Wrapper = styled.div`
  position: relative;
  display: inline-block;
`;

const TriggerButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  border-radius: ${({ theme }) => theme.borderRadius.full};
  transition: opacity 0.15s;

  &:hover {
    opacity: 0.8;
  }
`;

const Chevron = styled.span<{ $open: boolean }>`
  font-size: 0.6rem;
  color: ${({ theme }) => theme.colors.textMuted};
  transition: transform 0.2s;
  transform: ${({ $open }) => ($open ? 'rotate(180deg)' : 'rotate(0deg)')};
`;

const Dropdown = styled(motion.div)`
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  overflow: hidden;
  z-index: 50;
  min-width: 160px;
  box-shadow: ${({ theme }) => theme.shadows.xl};
`;

const DropdownItem = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  width: 100%;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  background: ${({ theme, $active }) => ($active ? theme.colors.surfaceHover : 'none')};
  border: none;
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.colors.text};
  text-align: left;
  transition: background 0.15s;

  &:hover {
    background: ${({ theme }) => theme.colors.surfaceHover};
  }
`;

const Saving = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  padding: 2px 6px;
`;

interface StatusSelectorProps {
  incidentId: string;
  status: IncidentStatus;
  onChange?: (newStatus: IncidentStatus) => void;
}

export default function StatusSelector({ incidentId, status, onChange }: StatusSelectorProps) {
  const [current, setCurrent] = useState<IncidentStatus>(status);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrent(status);
  }, [status]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSelect = async (newStatus: IncidentStatus) => {
    if (newStatus === current || saving) return;
    setOpen(false);
    setSaving(true);
    const prev = current;
    setCurrent(newStatus); // optimistic
    try {
      await updateIncidentStatus(incidentId, newStatus);
      onChange?.(newStatus);
    } catch {
      setCurrent(prev); // revert on error
    } finally {
      setSaving(false);
    }
  };

  return (
    <Wrapper ref={ref}>
      {saving ? (
        <Saving>Saving…</Saving>
      ) : (
        <TriggerButton onClick={() => setOpen((o) => !o)}>
          <StatusBadge status={current} />
          <Chevron $open={open}>▼</Chevron>
        </TriggerButton>
      )}

      <AnimatePresence>
        {open && (
          <Dropdown
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
          >
            {STATUSES.map((s) => (
              <DropdownItem key={s} $active={s === current} onClick={() => handleSelect(s)}>
                <StatusBadge status={s} />
              </DropdownItem>
            ))}
          </Dropdown>
        )}
      </AnimatePresence>
    </Wrapper>
  );
}
