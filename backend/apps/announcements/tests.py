def url(world, pk=None):
    base = f"/api/announcements/{world['room'].id}/"
    return f"{base}{pk}/" if pk else base


def test_rep_posts_class_wide_and_lecturer_cannot_see_it(api, world):
    r = api(world["rep"]).post(url(world), {"title": "Hi", "content": "All"})
    assert r.status_code == 201
    assert api(world["student"]).get(url(world)).data["count"] == 1
    assert api(world["lecturer"]).get(url(world)).data["count"] == 0


def test_student_cannot_publish(api, world):
    r = api(world["student"]).post(url(world), {"title": "x", "content": "y"})
    assert r.status_code == 403


def test_only_the_publisher_can_edit_course_content(api, world):
    body = {"title": "Quiz", "content": "Monday", "course": str(world["course"].id)}
    pk = api(world["lecturer"]).post(url(world), body).data["id"]
    assert api(world["rep"]).patch(url(world, pk), {"title": "No"}).status_code == 403
    assert (
        api(world["lecturer"]).patch(url(world, pk), {"title": "New"}).status_code
        == 200
    )
    assert api(world["lecturer"]).delete(url(world, pk)).status_code == 204


def test_search(api, world):
    api(world["rep"]).post(url(world), {"title": "Exam", "content": "Hall 2"})
    c = api(world["student"])
    assert c.get(url(world) + "?q=hall").data["count"] == 1
    assert c.get(url(world) + "?q=zzz").data["count"] == 0
