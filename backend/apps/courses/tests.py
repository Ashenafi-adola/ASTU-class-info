def base(world):
    return f"/api/courses/{world['room'].id}/"


def test_only_rep_creates_courses(api, world):
    body = {"name": "OS", "code": "CSE2"}
    assert api(world["student"]).post(base(world), body).status_code == 403
    assert api(world["rep"]).post(base(world), body).status_code == 201
    assert (
        api(world["rep"]).post(base(world), body).status_code == 400
    )  # duplicate code


def test_lecturer_sees_only_own_course(api, world):
    api(world["rep"]).post(base(world), {"name": "OS", "code": "CSE2"})
    assert len(api(world["student"]).get(base(world)).data) == 2
    assert [c["code"] for c in api(world["lecturer"]).get(base(world)).data] == ["CSE1"]


def test_replace_lecturer(api, world):
    url = f"{base(world)}{world['course'].id}/lecturer/"
    rep = api(world["rep"])
    assert rep.post(url).status_code == 400  # already has one
    assert rep.delete(url).status_code == 204
    assert rep.post(url).status_code == 201


def test_outsider_gets_404(api, world, make_user):
    assert api(make_user("outsider")).get(base(world)).status_code == 404
