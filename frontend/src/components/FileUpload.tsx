import { useState, useCallback, useRef } from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { uploadIncidentFile } from '../api/incidents';
import LoadingSpinner from './LoadingSpinner';
import ErrorMessage from './ErrorMessage';

const ACCEPTED_TYPES = ['.txt', '.log', '.json', '.csv'];
const MAX_SIZE = 10 * 1024 * 1024;

const DropZone = styled(motion.div)<{ $isDragging: boolean; $hasFile: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.xxl};
  border: 2px dashed ${({ theme, $isDragging, $hasFile }) =>
    $isDragging ? theme.colors.primary : $hasFile ? theme.colors.success : theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.xl};
  background: ${({ theme, $isDragging }) =>
    $isDragging
      ? theme.colors.primaryGlow
      : theme.colors.surface};
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
  min-height: 240px;
  position: relative;

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
    background: ${({ theme }) => theme.colors.surface};
    box-shadow: 0 0 0 4px ${({ theme }) => theme.colors.primaryGlow};
  }
`;

const DropIcon = styled(motion.div)`
  font-size: 2.5rem;
  opacity: 0.7;
`;

const DropText = styled.p`
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  font-weight: 500;
  text-align: center;
`;

const SubText = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
`;

const FileName = styled(motion.div)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 500;
`;

const Actions = styled.div`
  display: flex;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.md};
  margin-top: ${({ theme }) => theme.spacing.lg};
`;

const UploadButton = styled(motion.button)<{ disabled: boolean }>`
  padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.xl}`};
  background: ${({ theme, disabled }) =>
    disabled ? theme.colors.border : theme.gradients.primary};
  color: white;
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  font-weight: 700;
  cursor: ${({ disabled }) => (disabled ? 'not-allowed' : 'pointer')};
  opacity: ${({ disabled }) => (disabled ? 0.5 : 1)};
  box-shadow: ${({ disabled, theme }) =>
    disabled ? 'none' : theme.shadows.glow};
  transition: box-shadow 0.2s;

  &:hover:not(:disabled) {
    box-shadow: ${({ theme }) => theme.shadows.glowStrong};
  }
`;

const ClearButton = styled.button`
  padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.lg}`};
  background: none;
  color: ${({ theme }) => theme.colors.textMuted};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 500;
  transition: all 0.2s;

  &:hover {
    color: ${({ theme }) => theme.colors.text};
    border-color: ${({ theme }) => theme.colors.borderLight};
    background: ${({ theme }) => theme.colors.surfaceElevated};
  }
`;

const HiddenInput = styled.input`
  display: none;
`;

export default function FileUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const validateFile = useCallback((f: File): string | null => {
    const ext = '.' + (f.name.split('.').pop()?.toLowerCase() || '');
    if (!ACCEPTED_TYPES.includes(ext)) {
      return `Invalid file type. Accepted formats: ${ACCEPTED_TYPES.join(', ')}`;
    }
    if (f.size > MAX_SIZE) {
      return 'File size exceeds 10MB limit';
    }
    return null;
  }, []);

  const handleFile = useCallback(
    (f: File) => {
      const validationError = validateFile(f);
      if (validationError) {
        setError(validationError);
        setFile(null);
      } else {
        setError(null);
        setFile(f);
      }
    },
    [validateFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFile(droppedFile);
    },
    [handleFile]
  );

  const handleUpload = async () => {
    if (!file || isUploading) return;
    setIsUploading(true);
    setError(null);
    try {
      const incident = await uploadIncidentFile(file);
      navigate(`/incidents/${incident.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setIsUploading(false);
    }
  };

  if (isUploading) {
    return <LoadingSpinner message="Analyzing incident file..." />;
  }

  return (
    <div>
      <DropZone
        $isDragging={isDragging}
        $hasFile={!!file}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        whileTap={{ scale: 0.99 }}
      >
        <DropIcon
          animate={isDragging ? { scale: 1.2 } : { scale: 1 }}
          transition={{ duration: 0.2 }}
        >
          {file ? '📄' : isDragging ? '📂' : '📁'}
        </DropIcon>
        <DropText>
          {isDragging
            ? 'Release to analyze'
            : file
            ? file.name
            : 'Drag & drop a log file, or click to browse'}
        </DropText>
        {!file && (
          <SubText>Supports .txt, .log, .json, .csv — max 10 MB</SubText>
        )}
        <AnimatePresence>
          {file && (
            <FileName
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              ✓ Ready to analyze — {(file.size / 1024).toFixed(1)} KB
            </FileName>
          )}
        </AnimatePresence>
      </DropZone>

      <HiddenInput
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        onChange={(e) => {
          const selected = e.target.files?.[0];
          if (selected) handleFile(selected);
        }}
      />

      {error && (
        <div style={{ marginTop: '16px' }}>
          <ErrorMessage message={error} />
        </div>
      )}

      {file && !error && (
        <Actions>
          <ClearButton onClick={() => setFile(null)}>Clear</ClearButton>
          <UploadButton
            disabled={isUploading}
            onClick={handleUpload}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Analyze Incident
          </UploadButton>
        </Actions>
      )}
    </div>
  );
}
