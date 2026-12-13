import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Select } from '../components/common/Select';

describe('Custom Select Dropdown', () => {
  it('opens listbox, highlights options, and selects an option cleanly', async () => {
    const onChange = vi.fn();

    render(
      <Select
        label="Environment"
        name="environment"
        value="production"
        onChange={onChange}
        options={[
          { value: 'production', label: 'Production' },
          { value: 'staging', label: 'Staging' },
          { value: 'development', label: 'Development' },
        ]}
      />
    );

    const trigger = screen.getByRole('combobox', { name: /environment/i });
    expect(trigger).toHaveTextContent('Production');

    await userEvent.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('option', { name: 'Staging' }));
    expect(onChange).toHaveBeenCalledWith({
      target: { name: 'environment', value: 'staging' },
    });
  });
});
