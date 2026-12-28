import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider, SIGNED_OUT_EVENT } from '@/contexts/AuthContext';
import { useHashLocation } from '@/lib/hash-location';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { AppLayout } from '@/components/layout/AppLayout';

import Dashboard from '@/pages/Dashboard';
import MattersList from '@/pages/MattersList';
import MatterDetail from '@/pages/MatterDetail';
import NewMatter from '@/pages/NewMatter';
import ClientsList from '@/pages/ClientsList';
import ClientDetail from '@/pages/ClientDetail';
import NewClient from '@/pages/NewClient';
import TeamDirectory from '@/pages/TeamDirectory';
import Logins from '@/pages/Logins';

const onError = (error: unknown) => {
  if ((error as { status?: number }).status === 401) dispatchEvent(new Event(SIGNED_OUT_EVENT));
};
const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: {
    queries: {
      retry: (count, error) => ((error as { status?: number }).status ?? 500) >= 500 && count < 2,
    },
  },
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/matters" component={MattersList} />
        <Route path="/matters/new" component={NewMatter} />
        <Route path="/matters/:id" component={MatterDetail} />
        <Route path="/clients" component={ClientsList} />
        <Route path="/clients/new" component={NewClient} />
        <Route path="/clients/:id" component={ClientDetail} />
        <Route path="/team" component={TeamDirectory} />
        <Route path="/logins" component={Logins} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter hook={useHashLocation}>
            <AuthProvider>
              <Router />
            </AuthProvider>
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
