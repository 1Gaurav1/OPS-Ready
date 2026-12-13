import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, PageHeader } from '../components/common';
import { ServiceForm } from '../components/services';
import { getErrorMessage } from '../services/api';
import { createService } from '../services/serviceRegistryService';

export function AddServicePage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  async function handleCreate(payload) {
    setSubmitting(true);
    setServerError('');
    try {
      const result = await createService(payload);
      navigate(`/services/${result.service._id}`, { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Unable to register service.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Register New Service"
        description="Add a service to the registry and automatically run its initial readiness audit."
        actions={
          <Link to="/services">
            <Button variant="secondary" icon={ArrowLeft}>
              Back to Registry
            </Button>
          </Link>
        }
      />

      <Card className="max-w-4xl">
        <ServiceForm
          onSubmit={handleCreate}
          onCancel={() => navigate('/services')}
          submitting={submitting}
          serverError={serverError}
          submitLabel="Register & Run Initial Audit"
        />
      </Card>
    </div>
  );
}
