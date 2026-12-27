from apps.reports.models import ActivityLog


def report(api, user, target_type, target_id):
    return api(user).post(
        "/api/reports/",
        {"target_type": target_type, "target_id": str(target_id), "reason": "spam"},
    )


def test_report_does_not_suspend_class(api, world):
    assert report(api, world["student"], "class", world["room"].id).status_code == 201
    world["room"].refresh_from_db()
    assert world["room"].status == "active"


def test_only_admin_sees_queue(api, world, make_user):
    report(api, world["student"], "class", world["room"].id)
    assert api(world["rep"]).get("/api/reports/queue/").status_code == 403
    admin = make_user("admin", is_staff=True)
    assert api(admin).get("/api/reports/queue/").data["count"] == 1


def test_admin_suspends_class_and_it_is_logged(api, world, make_user):
    pk = report(api, world["student"], "class", world["room"].id).data["id"]
    admin = make_user("admin", is_staff=True)
    r = api(admin).post(f"/api/reports/{pk}/review/", {"action": "suspend"})
    assert r.status_code == 200
    world["room"].refresh_from_db()
    assert world["room"].status == "suspended"
    assert ActivityLog.objects.filter(action="report.suspend").exists()


def test_report_about_rep_message_is_escalated(api, world):
    url = f"/api/discussions/{world['room'].id}/messages/"
    pk = api(world["rep"]).post(url, {"content": "x"}).data["id"]
    assert report(api, world["student"], "message", pk).data["status"] == "escalated"


def test_lecturer_cannot_report_messages(api, world):
    url = f"/api/discussions/{world['room'].id}/messages/"
    pk = api(world["student"]).post(url, {"content": "x"}).data["id"]
    assert report(api, world["lecturer"], "message", pk).status_code == 404


def test_admin_can_find_and_restore_a_suspended_class(api, world, make_user):
    pk = report(api, world["student"], "class", world["room"].id).data["id"]
    admin = api(make_user("admin", is_staff=True))
    admin.post(f"/api/reports/{pk}/review/", {"action": "suspend"})
    found = admin.get("/api/reports/queue/?restorable=1").data["results"]
    assert found[0]["id"] == pk and "suspended" in found[0]["target_label"]
    assert (
        admin.post(f"/api/reports/{pk}/review/", {"action": "restore"}).status_code
        == 200
    )
    assert admin.get("/api/reports/queue/?restorable=1").data["count"] == 0
