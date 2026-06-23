import styled from 'styled-components';
import { motion } from 'framer-motion';
import FileUpload from '../components/FileUpload';

const Container = styled(motion.div)`
  max-width: 600px;
  margin: 0 auto;
`;

const PageHeader = styled.div`
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const Title = styled.h1`
  font-size: ${({ theme }) => theme.typography.fontSize['2xl']};
  font-weight: 800;
  letter-spacing: -0.03em;
  background: linear-gradient(135deg, #f1f5f9 0%, #94a3b8 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const Description = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  line-height: 1.6;
`;

const SupportedFormats = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-top: ${({ theme }) => theme.spacing.lg};
  flex-wrap: wrap;
`;

const FormatTag = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: 600;
  padding: 3px 10px;
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.full};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-family: ${({ theme }) => theme.typography.fontFamilyMono};
`;

export default function UploadPage() {
  return (
    <Container
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <PageHeader>
        <Title>Upload Incident Log</Title>
        <Description>
          Upload a log file, incident report, or deployment event file. The AI engine will parse
          events, identify root causes, and generate a full incident analysis.
        </Description>
        <SupportedFormats>
          {['.txt', '.log', '.json', '.csv'].map((fmt) => (
            <FormatTag key={fmt}>{fmt}</FormatTag>
          ))}
          <FormatTag>max 10 MB</FormatTag>
        </SupportedFormats>
      </PageHeader>
      <FileUpload />
    </Container>
  );
}
