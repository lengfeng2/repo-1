import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from '../components/ProtectedRoute';
import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';
import DailyMenu from '../pages/DailyMenu';
import MyOrders from '../pages/MyOrders';
import CancelOrder from '../pages/CancelOrder';
import DishManagement from '../pages/DishManagement';
import SubsidyAccount from '../pages/SubsidyAccount';
import MealPrepSummary from '../pages/MealPrepSummary';
import MonthlySettlement from '../pages/MonthlySettlement';
import DepartmentStats from '../pages/DepartmentStats';
import OperationLogs from '../pages/OperationLogs';
import MealConfig from '../pages/MealConfig';
import UserManagement from '../pages/UserManagement';
import Ratings from '../pages/Ratings';

const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'daily-menu', element: <DailyMenu /> },
      { path: 'my-orders', element: <MyOrders /> },
      { path: 'cancel', element: <ProtectedRoute roles={['employee']}><CancelOrder /></ProtectedRoute> },
      { path: 'dishes', element: <ProtectedRoute roles={['admin', 'canteen_admin']}><DishManagement /></ProtectedRoute> },
      { path: 'subsidy', element: <SubsidyAccount /> },
      { path: 'canteen/prep', element: <ProtectedRoute roles={['admin', 'canteen_admin']}><MealPrepSummary /></ProtectedRoute> },
      { path: 'settlement', element: <ProtectedRoute roles={['admin']}><MonthlySettlement /></ProtectedRoute> },
      { path: 'department-stats', element: <ProtectedRoute roles={['admin']}><DepartmentStats /></ProtectedRoute> },
      { path: 'logs', element: <ProtectedRoute roles={['admin']}><OperationLogs /></ProtectedRoute> },
      { path: 'meal-config', element: <ProtectedRoute roles={['admin']}><MealConfig /></ProtectedRoute> },
      { path: 'users', element: <ProtectedRoute roles={['admin']}><UserManagement /></ProtectedRoute> },
      { path: 'ratings', element: <Ratings /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);

export default router;
