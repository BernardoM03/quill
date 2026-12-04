import { Outlet, type RouteObject } from 'react-router';

//Routes and React Elements
import App from './App'
import Setup from './routes/Setup';
import Login from './routes/Login';
import AccountSettings from './routes/AccountSettings';
import Admin from './routes/Admin';
import NewCharacter from './routes/NewCharacter';
import CharacterPage from './routes/CharacterPage';
import CampaignSettings from './routes/CampaignSettings';
import Legal from './routes/Legal';
import Join from './routes/Join';
import CampaignView from './routes/CampaignView';
import MapPage from './routes/MapPage';
import CampaignSetup from './routes/CampaignSetup';
import { requireUser } from './auth/requireUser';

import { loginLoader, loginAction } from './loaders/loginRoute';
import { homeAction, homeLoader } from './loaders/homeRoute'
import { setupAction, setupLoader } from './loaders/setupRoute'


export default function AppRoutes(): RouteObject[] {
  return [
    {
      // Every signed-in page: a signed-out visitor goes to /login before anything renders.
      id: "protected",
      loader: requireUser,
      HydrateFallback: () => null,
      element: <Outlet />,
      children: [
        { path: "/", element: <App />, loader: homeLoader, action: homeAction },
        { path: "/account", element: <AccountSettings /> },
        { path: "/admin", element: <Admin /> },
        { path: "/campaign/setup", element: <CampaignSetup /> },
        { path: "/campaign/:campaignID/settings", element: <CampaignSettings /> },
        { path: "/campaign/:campaignID", element: <CampaignView /> },
        { path: "/campaign/:campaignID/maps/:mapID", element: <MapPage /> },
        { path: "/campaigns/:campaignID/characters/new", element: <NewCharacter /> },
        { path: "/characters/new", element: <NewCharacter /> },
        { path: "/characters/:characterID", element: <CharacterPage /> },
        { path: "/characters/:characterID/edit", element: <NewCharacter /> },
      ],
    },
    // Public pages handle a signed-out visitor themselves.
    { path: "/legal", element: <Legal /> },
    { path: "/setup", element: <Setup />, loader: setupLoader, action: setupAction },
    { path: "/login", element: <Login />, loader: loginLoader, action: loginAction },
    { path: "/join/:token", element: <Join /> },
  ];
}
