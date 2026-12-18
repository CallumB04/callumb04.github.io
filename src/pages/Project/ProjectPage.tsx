import { useParams } from "react-router-dom";
import Section from "../../components/Section/Section";
import { useEffect, useState } from "react";
import type { BlogPost, Project, Workplace } from "../../data/models";
import {
    loadAllBlogPosts,
    loadAllWorkplaces,
    loadProjectBySlug,
} from "../../data/loader";
import usePageTitle from "../../hooks/usePageTitle";
import Text from "../../components/Text/Text";
import Skill from "../../components/Skill/Skill";
import RedirectLabel from "../../components/Icon/RedirectLabel";
import ProjectStatus from "../../components/ProjectStatus/ProjectStatus";
import { twMerge } from "tailwind-merge";
import NotFoundPage from "../NotFound/NotFoundPage";
import BlogPostCard from "../../components/BlogPostCard/BlogPostCard";

const ProjectPage = () => {
    // get project slug from url to load data
    const { slug } = useParams();

    const [project, setProject] = useState<Project | undefined>(undefined);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const [selectedIndex, setSelectedIndex] = useState<number>(0);

    // width / height of the image stage, widened to fit the widest image
    const [stageAspect, setStageAspect] = useState<number>(16 / 10);

    // blog posts written about this project
    const [relatedBlogs, setRelatedBlogs] = useState<BlogPost[]>([]);

    // loaded to resolve the names of roles those posts relate to
    const [workplaces, setWorkplaces] = useState<Workplace[]>([]);

    // load project data into state
    useEffect(() => {
        const loadProjectData = async () => {
            if (slug) {
                const resp = await loadProjectBySlug(slug);
                if (resp) {
                    setProject(resp);
                    setSelectedIndex(0);
                    setStageAspect(16 / 10);
                }
                setIsLoading(false);
            }
        };

        loadProjectData();
    }, [slug]);

    // load blog posts related to this project into state
    useEffect(() => {
        const loadRelatedBlogs = async () => {
            const resp = await loadAllBlogPosts();
            setRelatedBlogs(
                resp.filter(
                    (b) => b.relatedProject && b.relatedProject === slug
                )
            );
        };

        loadRelatedBlogs();
    }, [slug]);

    // load the data needed to name the roles those posts relate to
    useEffect(() => {
        const loadRelationNames = async () => {
            setWorkplaces(await loadAllWorkplaces());
        };

        loadRelationNames();
    }, []);

    // each slide is one image, or a row of images shown side by side
    const slides = (project?.images ?? []).map((s) =>
        Array.isArray(s) ? s : [s]
    );
    const showSlide = (index: number) =>
        setSelectedIndex((index + slides.length) % slides.length);
    const imageURL = (img: string) =>
        "/project_images/" + project?.slug + "/" + img;

    usePageTitle(
        project?.title ? project.title + " | Callum Burgoyne" : "Page not found"
    );

    if (!isLoading && !project) {
        return <NotFoundPage />;
    }

    return (
        <main className="gap-10! sm:gap-12!">
            <Section>
                <div className="flex flex-col gap-2">
                    {/* Title */}
                    <Text
                        as="h1"
                        variant="primary"
                        className="text-4xl leading-tight font-semibold sm:text-5xl"
                    >
                        <span className="text-highlight">{project?.title}</span>
                    </Text>
                    {/* Status */}
                    <span className="flex flex-wrap items-center gap-2">
                        {project && (
                            <ProjectStatus status={project.status} size="md" />
                        )}
                    </span>
                </div>
                {/* Technologies + links */}
                <div className="flex flex-col gap-4">
                    <span className="flex flex-wrap gap-1">
                        {project?.technologies.map((t) => (
                            <Skill key={t} skill={t} />
                        ))}
                    </span>
                    <span className="flex flex-wrap gap-2">
                        {project?.githubRepo && (
                            <RedirectLabel
                                type="devicon"
                                to={"https://github.com/" + project.githubRepo}
                                icon="github-original"
                                label="View on GitHub"
                                newTab
                            />
                        )}
                        {project?.liveURL && (
                            <RedirectLabel
                                type="material"
                                to={project.liveURL}
                                icon="link"
                                label="Live Site"
                                newTab
                            />
                        )}
                    </span>
                </div>
            </Section>
            <Section header="Overview">
                <div className="flex flex-col gap-3">
                    {project?.longDescription
                        .split("\n")
                        .map((paragraph, i) => (
                            <Text
                                key={i}
                                variant="secondary"
                                className="font-body text-[1.0625rem] leading-8 tracking-[0.01em] sm:text-[1.125rem] sm:leading-[1.85]"
                            >
                                {paragraph}
                            </Text>
                        ))}
                </div>
            </Section>
            <Section header="Images">
                {/* Phone: every slide stacked, a row of screenshots as a grid */}
                <div className="flex flex-col gap-3 sm:hidden">
                    {project &&
                        slides.map((slide) => (
                            <div
                                key={slide.join()}
                                className="grid gap-2"
                                style={{
                                    gridTemplateColumns: `repeat(${Math.min(slide.length, 3)}, minmax(0, 1fr))`,
                                }}
                            >
                                {slide.map((img) => (
                                    <a
                                        key={img}
                                        href={imageURL(img)}
                                        target="_blank"
                                    >
                                        <img
                                            src={imageURL(img)}
                                            loading="lazy"
                                            className="border-card-border w-full rounded-md border"
                                        />
                                    </a>
                                ))}
                            </div>
                        ))}
                </div>
                {/* Desktop: one slide at a time in a stage of fixed shape, so
                    the arrows and counter never move as the slides change.
                    Every slide is rendered and faded in and out, so they are
                    all loaded before they're stepped to. Held back until the
                    project has loaded, so no src resolves to a 404. */}
                {project && slides.length > 0 && (
                    <div className="relative hidden sm:block">
                        <div
                            className="border-card-border bg-card-bg/40 relative w-full overflow-hidden rounded-lg border shadow-xl shadow-black/40"
                            style={{ aspectRatio: stageAspect }}
                        >
                            {slides.map((slide, i) => (
                                <div
                                    key={slide.join()}
                                    aria-hidden={i !== selectedIndex}
                                    className={twMerge(
                                        "absolute inset-0 flex items-center justify-center transition-opacity duration-300",
                                        slide.length > 1 && "gap-4 px-16 py-5",
                                        i === selectedIndex
                                            ? "opacity-100"
                                            : "pointer-events-none opacity-0"
                                    )}
                                >
                                    {slide.map((img) => (
                                        <a
                                            key={img}
                                            href={imageURL(img)}
                                            target="_blank"
                                            tabIndex={
                                                i === selectedIndex
                                                    ? undefined
                                                    : -1
                                            }
                                            className={
                                                slide.length > 1
                                                    ? "h-full shrink"
                                                    : "size-full"
                                            }
                                        >
                                            {slide.length > 1 ? (
                                                <img
                                                    src={imageURL(img)}
                                                    className="border-card-border h-full w-auto max-w-full rounded-md border object-contain"
                                                />
                                            ) : (
                                                <img
                                                    src={imageURL(img)}
                                                    onLoad={(e) => {
                                                        // the widest landscape image sets the
                                                        // stage's shape, so it fills the width
                                                        const {
                                                            naturalWidth: w,
                                                            naturalHeight: h,
                                                        } = e.currentTarget;
                                                        if (w > h)
                                                            setStageAspect(
                                                                (a) =>
                                                                    Math.max(
                                                                        a,
                                                                        w / h
                                                                    )
                                                            );
                                                    }}
                                                    className="size-full object-contain"
                                                />
                                            )}
                                        </a>
                                    ))}
                                </div>
                            ))}
                        </div>
                        {slides.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => showSlide(selectedIndex - 1)}
                                    aria-label="Previous image"
                                    className={twMerge(
                                        "bg-card-bg/70 text-text-primary hover:bg-card-bg hover:text-highlight border-card-border absolute top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border backdrop-blur transition-colors duration-200",
                                        "left-4"
                                    )}
                                >
                                    <i className="material-symbols-outlined text-xs">
                                        chevron_left
                                    </i>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => showSlide(selectedIndex + 1)}
                                    aria-label="Next image"
                                    className={twMerge(
                                        "bg-card-bg/70 text-text-primary hover:bg-card-bg hover:text-highlight border-card-border absolute top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border backdrop-blur transition-colors duration-200",
                                        "right-4"
                                    )}
                                >
                                    <i className="material-symbols-outlined text-xs">
                                        chevron_right
                                    </i>
                                </button>
                                <span className="bg-card-bg/70 text-text-primary border-card-border absolute right-4 bottom-4 rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums backdrop-blur">
                                    {selectedIndex + 1} of {slides.length}
                                </span>
                            </>
                        )}
                    </div>
                )}
            </Section>
            {/* Blog posts written about this project, hidden when there are none */}
            {relatedBlogs.length > 0 && (
                <Section
                    header="Blog posts"
                    redirect={{ text: "View all", to: "/blogs" }}
                >
                    <div className="flex flex-col gap-3">
                        {relatedBlogs.map((b) => (
                            <BlogPostCard
                                key={b.slug}
                                post={b}
                                workplaces={workplaces}
                                hideRelatedProject
                            />
                        ))}
                    </div>
                </Section>
            )}
        </main>
    );
};

export default ProjectPage;
