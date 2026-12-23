import PageEditor from "@/components/PageEditor";
export default function EditPage({ params }: { params: { id: string } }) { return <PageEditor id={params.id} />; }
