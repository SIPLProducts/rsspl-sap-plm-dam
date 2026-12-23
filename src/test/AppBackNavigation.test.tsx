import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppNavigationProvider, useAppBack } from '@/hooks/useAppBack';
import NotificationNumberEntry from '@/pages/NotificationNumberEntry';
import WorkOrderNumberEntry from '@/pages/WorkOrderNumberEntry';
import EquipmentNumberEntry from '@/pages/EquipmentNumberEntry';
import FunctionalLocationNumberEntry from '@/pages/FunctionalLocationNumberEntry';
import WorkCenterNumberEntry from '@/pages/WorkCenterNumberEntry';
import OrderConfirmationDisplay from '@/pages/OrderConfirmationDisplay';
import CalibrationResultsRecordingDisplay from '@/pages/CalibrationResultsRecordingDisplay';
import CalibrationUsageDecisionDisplay from '@/pages/CalibrationUsageDecisionDisplay';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
afterEach(cleanup);
function Controls() {
  const location = useLocation();
  const navigate = useNavigate();
  const back = useAppBack('/fallback');
  return <><output data-testid="location">{location.pathname + location.search + location.hash}:{JSON.stringify(location.state)}</output>
    <Link to="/source?filter=open#row" state={{ selected: '42' }}>Source</Link>
    <Link to="/target">Target</Link><Link to="/third">Third</Link>
    <button onClick={() => navigate('/target?filter=changed')}>Filter</button>
    <button onClick={() => navigate('/target', { replace: true })}>Replace</button>
    <button onClick={() => navigate(-1)}>Browser back</button><button onClick={() => navigate(1)}>Browser forward</button>
    <button onClick={back}>Return</button></>;
}
function setup(initial = '/source') {
  return render(<MemoryRouter initialEntries={[initial]}><AppNavigationProvider><Controls /></AppNavigationProvider></MemoryRouter>);
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const link = (name: string) => fireEvent.click(screen.getByRole('link', { name }));
describe('Safe previous-page navigation', () => {
  it('returns to the real preceding page including its query, hash and state', () => {
    setup('/initial'); link('Source'); link('Target'); click('Return');
    expect(screen.getByTestId('location')).toHaveTextContent('/source?filter=open#row:{"selected":"42"}');
  });
  it('uses fallback on direct entry even with a non-default entry key', () => {
    render(<MemoryRouter initialEntries={[{ pathname: '/target', key: 'deep-link' }]}><AppNavigationProvider><Controls /></AppNavigationProvider></MemoryRouter>);
    click('Return'); expect(screen.getByTestId('location')).toHaveTextContent('/fallback');
  });
  it('never returns to login', () => {
    setup('/login'); link('Target'); click('Return'); expect(screen.getByTestId('location')).toHaveTextContent('/fallback');
  });
  it('skips same-page filter history and returns to the originating page', () => {
    setup(); link('Target'); click('Filter'); click('Return'); expect(screen.getByTestId('location')).toHaveTextContent('/source');
  });
  it('uses fallback when the only preceding entries are same-page filters', () => {
    setup('/target'); click('Filter'); click('Return'); expect(screen.getByTestId('location')).toHaveTextContent('/fallback');
  });
  it('preserves the predecessor across a replace navigation', () => {
    setup(); link('Third'); click('Replace'); click('Return'); expect(screen.getByTestId('location')).toHaveTextContent('/source');
  });
  it('reconciles browser back/forward and truncates forward history on a new navigation', () => {
    setup(); link('Target'); link('Third'); click('Browser back'); click('Browser forward'); click('Return');
    expect(screen.getByTestId('location')).toHaveTextContent('/target');
    click('Browser back'); link('Third'); click('Return'); expect(screen.getByTestId('location')).toHaveTextContent('/source');
  });
  it('does not create a fallback/back loop', () => {
    setup('/target'); click('Return'); click('Return'); expect(screen.getByTestId('location')).toHaveTextContent('/fallback');
  });
});

describe('Screen return buttons', () => {
  const cases = [
    ['Notification Display entry', <NotificationNumberEntry mode="display" />, 'Cancel', '/notifications'],
    ['Notification Change entry', <NotificationNumberEntry mode="edit" />, 'Cancel', '/notifications'],
    ['Work Order Display entry', <WorkOrderNumberEntry mode="display" />, 'Cancel', '/work-orders'],
    ['Work Order Change entry', <WorkOrderNumberEntry mode="edit" />, 'Cancel', '/work-orders'],
    ['Equipment Display entry', <EquipmentNumberEntry mode="display" />, 'Cancel', '/equipment'],
    ['Functional Location entry', <FunctionalLocationNumberEntry mode="display" />, 'Cancel', '/functional-locations'],
    ['Work Centre entry', <WorkCenterNumberEntry mode="display" />, 'Cancel', '/work-centres'],
    ['Order Confirmation Display', <OrderConfirmationDisplay />, 'Close', '/work-orders'],
    ['Results Recording Display', <CalibrationResultsRecordingDisplay />, 'Back to Calibration', '/calibration'],
    ['Usage Decision Display', <CalibrationUsageDecisionDisplay />, 'Back to Calibration', '/calibration'],
  ] as const;
  for (const [name, element, button, fallback] of cases) {
    for (const direct of [false, true]) it(`${name}: ${direct ? 'direct entry falls back' : 'returns to source rather than dashboard'}`, () => {
      render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[direct ? '/target' : '/source?filter=mine']}><AppNavigationProvider>
        <Routes><Route path="/source" element={<Link to="/target">Open screen</Link>} /><Route path="/target" element={element} /><Route path="*" element={<div>Fallback page</div>} /></Routes>
        <Path />
      </AppNavigationProvider></MemoryRouter></QueryClientProvider>);
      if (!direct) link('Open screen');
      click(button);
      expect(screen.getByTestId('path').textContent).toBe(direct ? fallback : '/source?filter=mine');
    });
  }
});
function Path() { const l = useLocation(); return <output data-testid="path">{l.pathname + l.search}</output>; }