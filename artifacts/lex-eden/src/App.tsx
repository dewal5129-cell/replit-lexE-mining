import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from '@/contexts/ThemeContext';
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

const queryClient = new QueryClient();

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
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
