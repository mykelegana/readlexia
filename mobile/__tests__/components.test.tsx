import React from 'react';
import ReactTestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';

import { AppButton, MIN_TOUCH_TARGET } from '../src/components/AppButton';
import { ChoiceGroup } from '../src/components/ChoiceGroup';
import { Stepper } from '../src/components/Stepper';
import { ToggleRow } from '../src/components/ToggleRow';
import { DEFAULT_SETTINGS, LIMITS } from '../src/settings/model';
import { SettingsProvider } from '../src/state/SettingsContext';
import { openMemoryDatabase } from './helpers/nodeSqlite';

/** The props these tests read. react-test-renderer types props as `any`, so they are narrowed here once. */
interface A11yProps {
  accessibilityRole?: string;
  accessibilityLabel?: string;
  accessibilityState?: { disabled?: boolean; selected?: boolean; checked?: boolean };
  onPress?: () => void;
  onAccessibilityAction?: (event: { nativeEvent: { actionName: string } }) => void;
  style?: unknown;
}

function propsOf(node: ReactTestInstance | undefined): A11yProps {
  if (node === undefined) throw new Error('Element not found');
  const props: unknown = node.props;
  return props as A11yProps;
}

async function render(element: React.ReactElement): Promise<ReactTestRenderer.ReactTestRenderer> {
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await act(() => {
    renderer = ReactTestRenderer.create(
      <SettingsProvider db={openMemoryDatabase()} initial={DEFAULT_SETTINGS}>
        {element}
      </SettingsProvider>,
    );
  });
  if (renderer === undefined) throw new Error('Render failed');
  return renderer;
}

async function press(node: ReactTestInstance | undefined): Promise<void> {
  const onPress = propsOf(node).onPress;
  if (onPress === undefined) throw new Error('Element has no onPress');
  await act(() => onPress());
}

async function action(node: ReactTestInstance | undefined, actionName: string): Promise<void> {
  const handler = propsOf(node).onAccessibilityAction;
  if (handler === undefined) throw new Error('Element has no accessibility actions');
  await act(() => handler({ nativeEvent: { actionName } }));
}

function flatten(style: unknown): Record<string, unknown> {
  if (Array.isArray(style))
    return Object.assign({}, ...style.map(flatten)) as Record<string, unknown>;
  return typeof style === 'object' && style !== null ? (style as Record<string, unknown>) : {};
}

describe('accessibility basics', () => {
  it('buttons have a role, a label and a touch target of at least 56', async () => {
    const onPress = jest.fn();
    const r = await render(<AppButton label="Continue" onPress={onPress} />);
    const button = r.root.findByProps({ accessibilityRole: 'button' });
    expect(propsOf(button).accessibilityLabel).toBe('Continue');
    const style = propsOf(button).style;
    const resolved =
      typeof style === 'function'
        ? (style as (s: { pressed: boolean }) => unknown)({ pressed: false })
        : style;
    expect(flatten(resolved).minHeight).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    await press(button);
    expect(onPress).toHaveBeenCalled();
  });

  it('a disabled button reports its state to TalkBack', async () => {
    const r = await render(<AppButton label="Go" onPress={() => undefined} disabled />);
    const button = r.root.findByProps({ accessibilityRole: 'button' });
    expect(propsOf(button).accessibilityState).toEqual({ disabled: true });
  });

  it('choices form a radio group and the selected one is announced as selected', async () => {
    const onChange = jest.fn();
    const r = await render(
      <ChoiceGroup
        label="Background"
        value="beige"
        onChange={onChange}
        choices={[
          { value: 'light', label: 'Light' },
          { value: 'beige', label: 'Beige' },
        ]}
      />,
    );
    expect(
      propsOf(r.root.findByProps({ accessibilityRole: 'radiogroup' })).accessibilityLabel,
    ).toBe('Background');
    const radios = r.root.findAll(
      (n) => propsOf(n).accessibilityRole === 'radio' && propsOf(n).onPress !== undefined,
    );
    expect(radios.filter((n) => propsOf(n).accessibilityState?.selected === true)).toHaveLength(1);
    const light = radios.find((n) => propsOf(n).accessibilityLabel?.includes('Light') === true);
    await press(light);
    expect(onChange).toHaveBeenCalledWith('light');
  });

  it('a stepper is adjustable, stays within its range and offers increment and decrement', async () => {
    const onChange = jest.fn();
    const r = await render(
      <Stepper
        label="Text size"
        value={LIMITS.fontSize.max}
        range={LIMITS.fontSize}
        onChange={onChange}
        format={(v) => `${v}`}
      />,
    );
    const adjustable = r.root.findAll(
      (n) =>
        propsOf(n).accessibilityRole === 'adjustable' &&
        propsOf(n).onAccessibilityAction !== undefined,
    )[0];
    await action(adjustable, 'increment');
    expect(onChange).not.toHaveBeenCalled();
    await action(adjustable, 'decrement');
    expect(onChange).toHaveBeenCalledWith(LIMITS.fontSize.max - LIMITS.fontSize.step);
  });

  it('a toggle is a switch with its state written out', async () => {
    const onChange = jest.fn();
    const r = await render(<ToggleRow label="Reading ruler" value onChange={onChange} />);
    const toggle = r.root.findAll(
      (n) => propsOf(n).accessibilityRole === 'switch' && propsOf(n).onPress !== undefined,
    )[0];
    expect(propsOf(toggle).accessibilityState).toEqual(expect.objectContaining({ checked: true }));
    await press(toggle);
    expect(onChange).toHaveBeenCalledWith(false);
  });
});
