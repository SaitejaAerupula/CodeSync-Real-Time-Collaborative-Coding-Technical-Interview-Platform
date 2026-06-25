import Navbar from './Navbar';

const Layout = ({ children }) => (
  <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
    <Navbar />
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
  </div>
);

export default Layout;
