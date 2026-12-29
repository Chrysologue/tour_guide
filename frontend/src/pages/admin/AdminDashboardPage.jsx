import AdminLayout from '../../components/admin/AdminLayout';
import MediaSection from '../../components/admin/MediaSection';
import CircuitsSection from '../../components/admin/CircuitsSection';
import InquiriesSection from '../../components/admin/InquiriesSection';
import ReviewsSection from '../../components/admin/ReviewsSection';

export default function AdminDashboardPage() {
  return (
    <AdminLayout>
      {({ activeSection, search }) => (
        <>
          {activeSection === 'inquiries' && <InquiriesSection search={search} />}
          {activeSection === 'circuits' && <CircuitsSection search={search} />}
          {activeSection === 'media' && <MediaSection search={search} />}
          {activeSection === 'reviews' && <ReviewsSection search={search} />}

          {/* Add the other sections here as you build them:
          {activeSection === 'overview' && <OverviewSection />}
          {activeSection === 'admins' && <AdminsSection search={search} />}
          */}
        </>
      )}
    </AdminLayout>
  );
}
