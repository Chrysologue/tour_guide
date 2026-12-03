import AdminLayout from '../../components/admin/AdminLayout';
import MediaSection from '../../components/admin/MediaSection';

export default function AdminDashboardPage() {
  return (
    <AdminLayout>
      {({ activeSection, search }) => (
        <>
          {activeSection === 'media' && <MediaSection search={search} />}

          {/* Add the other sections here as you build them:
          {activeSection === 'overview' && <OverviewSection />}
          {activeSection === 'inquiries' && <InquiriesSection search={search} />}
          {activeSection === 'circuits' && <CircuitsSection search={search} />}
          {activeSection === 'reviews' && <ReviewsSection search={search} />}
          {activeSection === 'admins' && <AdminsSection search={search} />}
          */}
        </>
      )}
    </AdminLayout>
  );
}
