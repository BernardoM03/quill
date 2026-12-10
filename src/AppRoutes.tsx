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


import { requireUser } from './loaders/requireUser';
import { loginLoader, loginAction } from './loaders/loginRoute';
import { homeLoader } from './loaders/homeRoute'
import { setupAction, setupLoader } from './loaders/setupRoute'
import { requireAdmin } from './loaders/requireAdmin';
import { setupCampaignNameAction, campaignSettingsLoader, campaignSettingsNameAction, campaignSettingsDescriptionAction, campaignSettingsQuestionsAction } from './loaders/campaignRoute';


export default function AppRoutes(): RouteObject[] {
  return [
    {
      // Every signed-in page: a signed-out visitor goes to /login before anything renders.
      id: "protected",
      loader: requireUser,
      HydrateFallback: () => null,
      element: <Outlet />,
      children: [
        { path: "/", element: <App />, loader: homeLoader },
        { path: "/account", element: <AccountSettings />, loader: homeLoader},
        { path: "/admin", element: <Admin /> },
        { path: "/campaign/setup", element: <CampaignSetup />, loader: requireAdmin, action: setupCampaignNameAction},
        {
          path: "/campaign/:campaignID/settings",
          element: <CampaignSettings />,
          loader: campaignSettingsLoader,
          children: [
            { path: "name", action: campaignSettingsNameAction },
            { path: "description", action: campaignSettingsDescriptionAction },
            { path: "questions", action: campaignSettingsQuestionsAction },
          ],
        },
        { path: "/campaign/:campaignID", element: <CampaignView /> },
        { path: "/campaign/:campaignID/maps/:mapID", element: <MapPage /> },
        { path: "/campaigns/:campaignID/characters/new", element: <NewCharacter /> },
        { path: "/characters/new", element: <NewCharacter /> },
        { path: "/characters/:characterID", element: <CharacterPage /> },
        { path: "/characters/:characterID/edit", element: <NewCharacter /> },
      ],
    },
    { path: "/legal", element: <Legal /> },
    { path: "/setup", element: <Setup />, loader: setupLoader, action: setupAction },
    { path: "/login", element: <Login />, loader: loginLoader, action: loginAction },
    { path: "/join/:token", element: <Join /> },
  ];
}
