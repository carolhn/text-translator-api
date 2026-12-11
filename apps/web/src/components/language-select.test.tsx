// @vitest-environment jsdom
import { LanguageSelect } from '@/components/language-select';
import { AUTO_DETECT } from '@/lib/languages';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

const options = [
  { code: 'EN', label: 'English' },
  { code: 'PT', label: 'Portuguese' },
  { code: 'AR', label: 'Arabic' },
  { code: 'FR', label: 'French' },
  { code: 'DE', label: 'German' },
];

function renderSelect(props: Partial<React.ComponentProps<typeof LanguageSelect>> = {}) {
  const onValueChange = vi.fn();

  render(
    <LanguageSelect
      id="source-lang"
      label="From"
      value="EN"
      options={options}
      preferredCodes={['EN', 'PT']}
      onValueChange={onValueChange}
      {...props}
    />,
  );

  return { onValueChange };
}

async function openSelect(user: ReturnType<typeof userEvent.setup>) {
  screen.getByRole('combobox', { name: 'From' }).focus();
  await user.keyboard('{Enter}');
}

describe('LanguageSelect', () => {
  it('renders the label and selected language', () => {
    renderSelect();

    expect(screen.getByRole('combobox', { name: 'From' })).toHaveTextContent('English');
  });

  it('renders automatic detection when enabled', async () => {
    const user = userEvent.setup();

    renderSelect({
      allowAutoDetect: true,
      value: AUTO_DETECT,
    });

    expect(screen.getByRole('combobox', { name: 'From' })).toHaveTextContent(
      'Detect automatically',
    );

    await openSelect(user);

    expect(
      screen.getByRole('option', {
        name: 'Detect automatically',
      }),
    ).toBeInTheDocument();
  });

  it('does not render automatic detection by default', async () => {
    const user = userEvent.setup();

    renderSelect();

    await openSelect(user);

    expect(
      screen.queryByRole('option', {
        name: 'Detect automatically',
      }),
    ).not.toBeInTheDocument();
  });

  it('groups preferred and other languages', async () => {
    const user = userEvent.setup();

    renderSelect();

    await openSelect(user);

    expect(screen.getByText('Preferred languages')).toBeInTheDocument();

    expect(screen.getByText('Other languages')).toBeInTheDocument();
  });

  it('renders preferred languages before other languages', async () => {
    const user = userEvent.setup();

    renderSelect({
      allowAutoDetect: true,
      value: AUTO_DETECT,
    });

    await openSelect(user);

    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Detect automatically',
      'English',
      'Portuguese',
      'Arabic',
      'French',
      'German',
    ]);
  });

  it('does not duplicate preferred languages', async () => {
    const user = userEvent.setup();

    renderSelect();

    await openSelect(user);

    expect(screen.getAllByRole('option', { name: 'English' })).toHaveLength(1);

    expect(screen.getAllByRole('option', { name: 'Portuguese' })).toHaveLength(1);
  });

  it('does not render an empty preferred languages group', async () => {
    const user = userEvent.setup();

    renderSelect({
      preferredCodes: ['ES'],
    });

    await openSelect(user);

    expect(screen.queryByText('Preferred languages')).not.toBeInTheDocument();

    expect(screen.getByText('Other languages')).toBeInTheDocument();
  });

  it('does not render an empty other languages group', async () => {
    const user = userEvent.setup();

    renderSelect({
      options: options.slice(0, 2),
    });

    await openSelect(user);

    expect(screen.getByText('Preferred languages')).toBeInTheDocument();

    expect(screen.queryByText('Other languages')).not.toBeInTheDocument();
  });

  it('supports automatic detection without available languages', async () => {
    const user = userEvent.setup();

    renderSelect({
      options: [],
      allowAutoDetect: true,
      value: AUTO_DETECT,
    });

    await openSelect(user);

    expect(screen.getAllByRole('option')).toHaveLength(1);

    expect(
      screen.getByRole('option', {
        name: 'Detect automatically',
      }),
    ).toBeInTheDocument();
  });

  it('disables the language selector when requested', () => {
    renderSelect({ disabled: true });

    expect(screen.getByRole('combobox', { name: 'From' })).toBeDisabled();
  });

  it('calls onValueChange when selecting a language', async () => {
    const user = userEvent.setup();

    const { onValueChange } = renderSelect();

    await openSelect(user);

    const option = await screen.findByRole('option', {
      name: 'Portuguese',
    });

    option.focus();

    await user.keyboard('{Enter}');

    expect(onValueChange).toHaveBeenCalledOnce();
    expect(onValueChange).toHaveBeenCalledWith('PT');
  });
});
